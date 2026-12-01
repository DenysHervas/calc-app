#!/usr/bin/env python3
"""
Сервер калькулятора грузоперевозок по Украине.
Раздает статические файлы и предоставляет API:
  - POST/GET /api/route — построение маршрута через OpenRouteService строго по Украине
    (с сохранением законного транзита по М15 через участок Паланки).
  - GET /api/fuel (и /api/fuel-price) — получение средней цены ДТ по Украине с кэшированием и фолбэком.
  - GET /api/health — проверка состояния сервиса.

Запуск: python server.py
Переменные окружения:
  - PORT: порт сервера (по умолчанию 8080, совместимо с Render)
  - ORS_API_KEY: API-ключ OpenRouteService
"""

import html as html_lib
import http.server
import json
import math
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from concurrent.futures import ThreadPoolExecutor

DIRECTORY = os.path.dirname(os.path.abspath(__file__))


def _load_dotenv(env_path: str) -> None:
    """Загружает переменные из .env стандартной библиотекой (без перезаписи заданных env)."""
    if not os.path.isfile(env_path):
        return
    try:
        with open(env_path, "r", encoding="utf-8") as fh:
            for raw_line in fh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                if line.startswith("export "):
                    line = line[7:].strip()
                if "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip()
                if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
                    value = value[1:-1]
                elif " #" in value:
                    value = value.split(" #", 1)[0].rstrip()
                if key and not os.environ.get(key):
                    os.environ[key] = value
    except OSError:
        pass


_load_dotenv(os.path.join(DIRECTORY, ".env"))

PORT = int(os.environ.get("PORT", "8080"))

# Координаты [lng, lat] по стандарту GeoJSON/ORS для трассы М15 через Маяки и Паланку (Украина)
MAIAKI_WAYPOINT = [30.2706, 46.4126]  # Маяки (Одесская обл., М15 восточнее Паланки)
PALANKA_WEST_UA = [30.0779, 46.3501]  # Удобное / Казацкое (Одесская обл., М15 южнее Паланки)

# Внутренние ID стран OpenRouteService (GIScience/openrouteservice country-list.md)
# 16=Belarus, 88=Hungary, 129=Moldova, 159=Poland, 162=Romania, 163=Russian Federation, 179=Slovakia
NEIGHBOR_COUNTRIES_ALL = [16, 88, 129, 159, 162, 163, 179]
NEIGHBOR_COUNTRIES_EXCEPT_MOLDOVA = [16, 88, 159, 162, 163, 179]
ALLOWED_PROFILES = {"driving-car", "driving-hgv"}

# Настройки кэша топлива и маршрутов
FUEL_CACHE_TTL_SECONDS = 1800  # 30 минут
FUEL_FALLBACK_PRICE = 92.40
ROUTE_CACHE_TTL_SECONDS = 3600  # 1 час
ROUTE_CACHE_MAX_ITEMS = 256

_fuel_lock = threading.Lock()
_fuel_cache = {
    "timestamp": 0.0,
    "data": None,
}

_route_lock = threading.Lock()
_route_cache = {}
_palanka_corridor_cache = {}


def _is_bessarabia_point(lat: float, lng: float) -> bool:
    """Проверяет, находится ли точка в украинской Бессарабии (юго-западнее Днестровского лимана)."""
    return lat < 46.39 and 28.0 <= lng <= 30.48


def _is_deep_bessarabia_point(lat: float, lng: float) -> bool:
    """Города Бессарабии за Паланкой (Измаил, Рени, Болград, Килия, Арциз), куда основной путь идет по М15."""
    return lat < 46.36 and 28.0 <= lng <= 30.15


def _http_get_text(url: str, timeout: int = 10) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; UkraineFreightCalc/2.0)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "uk-UA,uk;q=0.9,ru;q=0.8,en;q=0.7",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        charset = resp.headers.get_content_charset() or "utf-8"
        return raw.decode(charset, errors="replace")


def _parse_price(raw_str: str):
    try:
        val = float(raw_str.strip().replace(",", ".").replace("\xa0", ""))
        if 20.0 <= val <= 300.0:
            return round(val, 2)
    except (ValueError, TypeError):
        pass
    return None


def _fetch_fuel_minfin_dt():
    url = "https://index.minfin.com.ua/markets/fuel/dt/"
    body = _http_get_text(url, timeout=10)

    # Основная таблица текущей средней цены ДТ по Украине: "... по Украине: ... <table ...><big>95,35</big>"
    m = re.search(
        r"по\s+Украине:.*?<table[^>]*>.*?<tr>\s*<td[^>]*>\s*(\d{2}\.\d{2}\.\d{4})?.*?<big>\s*(\d{2,3}[.,]\d{1,2})\s*</big>",
        body,
        re.S | re.I,
    )
    if not m:
        m = re.search(
            r"<table[^>]*class=['\"]line['\"][^>]*>.*?<tr>\s*<td[^>]*>\s*(\d{2}\.\d{2}\.\d{4})?.*?<big>\s*(\d{2,3}[.,]\d{1,2})\s*</big>",
            body,
            re.S | re.I,
        )
    if not m:
        raise ValueError("Не найдена таблица цены ДТ на index.minfin.com.ua/markets/fuel/dt/")

    price = _parse_price(m.group(2))
    if price is None:
        raise ValueError("Некорректное значение цены на index.minfin.com.ua/markets/fuel/dt/")

    date_str = m.group(1) or ""
    upd_match = re.search(r"class=['\"]idx-updatetime['\"]>([^<]+)<", body)
    updated_at = html_lib.unescape(upd_match.group(1)).replace("\xa0", " ").strip() if upd_match else date_str

    return {
        "price": price,
        "currency": "UAH",
        "unit": "л",
        "source": "minfin_dt",
        "sourceName": "Мінфін (index.minfin.com.ua)",
        "sourceUrl": url,
        "updatedAt": updated_at,
        "fallback": False,
        "stale": False,
    }


def _fetch_fuel_minfin_summary():
    url = "https://index.minfin.com.ua/markets/fuel/"
    body = _http_get_text(url, timeout=10)

    m = re.search(
        r"href=['\"]/markets/fuel/dt/['\"][^>]*>.*?<big>\s*(\d{2,3}[.,]\d{1,2})\s*</big>",
        body,
        re.S | re.I,
    )
    if not m:
        raise ValueError("Не найдена строка ДТ на index.minfin.com.ua/markets/fuel/")

    price = _parse_price(m.group(1))
    if price is None:
        raise ValueError("Некорректное значение цены на index.minfin.com.ua/markets/fuel/")

    upd_match = re.search(r"class=['\"]idx-updatetime['\"]>([^<]+)<", body)
    updated_at = html_lib.unescape(upd_match.group(1)).replace("\xa0", " ").strip() if upd_match else ""

    return {
        "price": price,
        "currency": "UAH",
        "unit": "л",
        "source": "minfin_summary",
        "sourceName": "Мінфін (сводка АЗС)",
        "sourceUrl": url,
        "updatedAt": updated_at,
        "fallback": False,
        "stale": False,
    }


def _fetch_fuel_autoria():
    url = "https://auto.ria.com/uk/toplivo/"
    body = _http_get_text(url, timeout=10)

    m = re.search(
        r"toplivo/dt/[^>]*>\s*ДП\s*</a>\s*</div>\s*<div[^>]*>\s*(\d{2,3}[.,]\d{1,2})\s*</div>",
        body,
        re.S | re.I,
    )
    if not m:
        raise ValueError("Не найдена цена ДП в сводной таблице auto.ria.com/uk/toplivo/")

    price = _parse_price(m.group(1))
    if price is None:
        raise ValueError("Некорректное значение цены на auto.ria.com")

    date_match = re.search(r"Інформація\s+оновлена.*?(\d{4}-\d{2}-\d{2})", body, re.S)
    updated_at = date_match.group(1) if date_match else ""

    return {
        "price": price,
        "currency": "UAH",
        "unit": "л",
        "source": "autoria",
        "sourceName": "AUTO.RIA (auto.ria.com)",
        "sourceUrl": url,
        "updatedAt": updated_at,
        "fallback": False,
        "stale": False,
    }


def get_diesel_price(force_refresh: bool = False) -> dict:
    """Возвращает среднюю цену ДТ по Украине с кэшированием и каскадным фолбэком."""
    now = time.time()
    with _fuel_lock:
        cached = _fuel_cache["data"]
        age = now - _fuel_cache["timestamp"]
        if not force_refresh and cached is not None and age < FUEL_CACHE_TTL_SECONDS:
            return {**cached, "cached": True, "cacheAgeSeconds": int(age)}

    errors = []
    for fetcher in (_fetch_fuel_minfin_dt, _fetch_fuel_minfin_summary, _fetch_fuel_autoria):
        try:
            fresh = fetcher()
            fresh["fetchedAt"] = int(time.time())
            with _fuel_lock:
                _fuel_cache["timestamp"] = time.time()
                _fuel_cache["data"] = fresh
            return {**fresh, "cached": False, "cacheAgeSeconds": 0}
        except Exception as exc:
            errors.append(f"{fetcher.__name__}: {exc}")

    with _fuel_lock:
        stale_cached = _fuel_cache["data"]
        stale_age = int(time.time() - _fuel_cache["timestamp"]) if _fuel_cache["timestamp"] else 0

    if stale_cached is not None:
        return {
            **stale_cached,
            "cached": True,
            "stale": True,
            "fallback": True,
            "cacheAgeSeconds": stale_age,
            "warning": "Источники временно недоступны, использовано последнее кэшированное значение.",
            "errors": errors,
        }

    return {
        "price": FUEL_FALLBACK_PRICE,
        "currency": "UAH",
        "unit": "л",
        "source": "fallback",
        "sourceName": "Базовый резерв (офлайн)",
        "sourceUrl": "",
        "updatedAt": "",
        "cached": False,
        "stale": True,
        "fallback": True,
        "warning": "Не удалось получить цену ДТ от внешних источников; применено резервное значение.",
        "errors": errors,
    }


class RoutingError(Exception):
    def __init__(self, message: str, code: str = "ORS_ERROR", status: int = 502, details=None):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status = status
        self.details = details


def _call_ors_directions(
    coords_lng_lat: list,
    profile: str,
    api_key: str,
    avoid_countries: list,
    avoid_controlled_borders: bool = True,
) -> dict:
    """Выполняет POST-запрос к OpenRouteService v2 Directions GeoJSON."""
    url = f"https://api.heigit.org/openrouteservice/v2/directions/{profile}/geojson"
    options = {}
    if avoid_controlled_borders:
        options["avoid_borders"] = "controlled"
    if avoid_countries:
        options["avoid_countries"] = avoid_countries

    payload = {
        "coordinates": coords_lng_lat,
        "instructions": False,
        "preference": "recommended",
    }
    if options:
        payload["options"] = options

    body_bytes = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body_bytes,
        method="POST",
        headers={
            "Authorization": api_key,
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json, application/geo+json",
            "User-Agent": "UkraineFreightCalc/2.0",
        },
    )

    try:
        with urllib.request.urlopen(req, timeout=14) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        ors_msg = err_body
        ors_code = None
        try:
            parsed = json.loads(err_body)
            if isinstance(parsed, dict):
                err_obj = parsed.get("error")
                if isinstance(err_obj, dict):
                    ors_msg = err_obj.get("message") or str(err_obj)
                    ors_code = err_obj.get("code")
                elif isinstance(err_obj, str):
                    ors_msg = err_obj
                elif parsed.get("message"):
                    ors_msg = parsed["message"]
        except json.JSONDecodeError:
            pass

        if exc.code in (401, 403):
            raise RoutingError(
                f"Ошибка авторизации OpenRouteService (HTTP {exc.code}): {ors_msg}",
                code="ORS_AUTH_ERROR",
                status=502,
                details={"httpStatus": exc.code, "orsCode": ors_code},
            )
        if exc.code == 429:
            raise RoutingError(
                "Превышен лимит запросов OpenRouteService (HTTP 429). Повторите попытку позже.",
                code="ORS_RATE_LIMIT",
                status=429,
                details={"httpStatus": 429, "orsCode": ors_code},
            )
        raise RoutingError(
            f"OpenRouteService вернул ошибку (HTTP {exc.code}): {ors_msg}",
            code="ORS_API_ERROR",
            status=502,
            details={"httpStatus": exc.code, "orsCode": ors_code},
        )
    except urllib.error.URLError as exc:
        raise RoutingError(
            f"Сетевая ошибка при обращении к OpenRouteService: {exc.reason}",
            code="ORS_NETWORK_ERROR",
            status=504,
        )
    except TimeoutError:
        raise RoutingError(
            "Превышено время ожидания ответа от OpenRouteService.",
            code="ORS_TIMEOUT",
            status=504,
        )

    features = data.get("features") or []
    if not features:
        raise RoutingError(
            "OpenRouteService не вернул маршрут между выбранными точками.",
            code="ORS_NO_ROUTE",
            status=404,
        )

    feat = features[0]
    summary = (feat.get("properties") or {}).get("summary") or {}
    geom = feat.get("geometry") or {}
    raw_coords = geom.get("coordinates") or []
    if not raw_coords:
        raise RoutingError(
            "OpenRouteService вернул пустую геометрию маршрута.",
            code="ORS_EMPTY_GEOMETRY",
            status=502,
        )

    lat_lng_coords = [[round(pt[1], 6), round(pt[0], 6)] for pt in raw_coords]
    return {
        "distanceMeters": float(summary.get("distance", 0.0)),
        "durationSeconds": float(summary.get("duration", 0.0)),
        "coordinates": lat_lng_coords,
    }


def _get_palanka_corridor_segment(east_to_west: bool, profile: str, api_key: str) -> dict:
    """Возвращает короткий участок М15 через Паланку (Маяки <-> Удобное) с кэшированием."""
    cache_key = (profile, "E2W" if east_to_west else "W2E")
    with _route_lock:
        if cache_key in _palanka_corridor_cache:
            return _palanka_corridor_cache[cache_key]

    pair = [list(MAIAKI_WAYPOINT), list(PALANKA_WEST_UA)] if east_to_west else [list(PALANKA_WEST_UA), list(MAIAKI_WAYPOINT)]
    seg = _call_ors_directions(
        pair,
        profile=profile,
        api_key=api_key,
        avoid_countries=NEIGHBOR_COUNTRIES_EXCEPT_MOLDOVA,
        avoid_controlled_borders=False,
    )
    with _route_lock:
        _palanka_corridor_cache[cache_key] = seg
    return seg


def _merge_segments(segments: list) -> dict:
    total_dist = sum(s["distanceMeters"] for s in segments)
    total_dur = sum(s["durationSeconds"] for s in segments)
    merged_coords = []
    for idx, seg in enumerate(segments):
        pts = seg["coordinates"]
        if idx > 0 and merged_coords and pts:
            if merged_coords[-1] == pts[0]:
                pts = pts[1:]
        merged_coords.extend(pts)

    return {
        "distanceMeters": round(total_dist, 1),
        "distanceKm": max(1, round(total_dist / 1000.0)),
        "durationSeconds": round(total_dur, 1),
        "coordinates": merged_coords,
    }


def _route_via_palanka(
    from_lat: float,
    from_lng: float,
    to_lat: float,
    to_lng: float,
    from_is_bessarabia: bool,
    profile: str,
    api_key: str,
) -> dict:
    """
    Строит маршрут между материковой Украиной и Бессарабией:
    оба плеча по Украине строго с avoid_borders='controlled' и исключением всех 7 соседних стран,
    а переход через Днестровский лиман выполняется строго по транзитному коридору М15 через Паланку.
    """
    east_to_west = not from_is_bessarabia
    first_anchor = list(MAIAKI_WAYPOINT) if east_to_west else list(PALANKA_WEST_UA)
    second_anchor = list(PALANKA_WEST_UA) if east_to_west else list(MAIAKI_WAYPOINT)

    with ThreadPoolExecutor(max_workers=3) as pool:
        f_leg1 = pool.submit(
            _call_ors_directions,
            [[from_lng, from_lat], first_anchor],
            profile,
            api_key,
            NEIGHBOR_COUNTRIES_ALL,
            True,
        )
        f_corridor = pool.submit(_get_palanka_corridor_segment, east_to_west, profile, api_key)
        f_leg3 = pool.submit(
            _call_ors_directions,
            [second_anchor, [to_lng, to_lat]],
            profile,
            api_key,
            NEIGHBOR_COUNTRIES_ALL,
            True,
        )
        seg1 = f_leg1.result()
        seg2 = f_corridor.result()
        seg3 = f_leg3.result()

    merged = _merge_segments([seg1, seg2, seg3])
    merged["viaPalanka"] = True
    merged["profile"] = profile
    merged["provider"] = "openrouteservice"
    return merged


def _route_single_segment(
    from_lat: float,
    from_lng: float,
    to_lat: float,
    to_lng: float,
    profile: str,
    api_key: str,
) -> dict:
    """Строит один сегмент маршрута строго по Украине (с транзитом через Маяки/Паланку М15 для Бессарабии)."""
    if abs(from_lat - to_lat) < 1e-5 and abs(from_lng - to_lng) < 1e-5:
        return {
            "distanceMeters": 0.0,
            "durationSeconds": 0.0,
            "coordinates": [[round(from_lat, 6), round(from_lng, 6)]],
            "viaPalanka": False,
        }

    from_bess = _is_bessarabia_point(from_lat, from_lng)
    to_bess = _is_bessarabia_point(to_lat, to_lng)
    crosses_liman = from_bess != to_bess
    deep_cross = crosses_liman and (
        _is_deep_bessarabia_point(from_lat, from_lng) or _is_deep_bessarabia_point(to_lat, to_lng)
    )

    if deep_cross:
        res = _route_via_palanka(from_lat, from_lng, to_lat, to_lng, from_bess, profile, api_key)
        return {
            "distanceMeters": res["distanceMeters"],
            "durationSeconds": res["durationSeconds"],
            "coordinates": res["coordinates"],
            "viaPalanka": True,
        }

    try:
        seg = _call_ors_directions(
            [[from_lng, from_lat], [to_lng, to_lat]],
            profile=profile,
            api_key=api_key,
            avoid_countries=NEIGHBOR_COUNTRIES_ALL,
            avoid_controlled_borders=True,
        )
        return {
            "distanceMeters": seg["distanceMeters"],
            "durationSeconds": seg["durationSeconds"],
            "coordinates": seg["coordinates"],
            "viaPalanka": False,
        }
    except RoutingError as err:
        # Если маршрут пересекает Днестровский лиман (например, Белгород-Днестровский при закрытой Затоке),
        # переключаемся на законный транзит через Паланку (М15).
        if crosses_liman and err.code == "ORS_API_ERROR":
            res = _route_via_palanka(from_lat, from_lng, to_lat, to_lng, from_bess, profile, api_key)
            return {
                "distanceMeters": res["distanceMeters"],
                "durationSeconds": res["durationSeconds"],
                "coordinates": res["coordinates"],
                "viaPalanka": True,
            }
        raise


def calculate_ukraine_multi_route(points_lng_lat: list, profile: str = "driving-car") -> dict:
    """Строит маршрут из 2 и более точек [lng, lat] по последовательным сегментам внутри Украины."""
    api_key = os.environ.get("ORS_API_KEY", "").strip()
    if not api_key:
        raise RoutingError(
            "API-ключ OpenRouteService не задан (переменная окружения ORS_API_KEY отсутствует).",
            code="ORS_API_KEY_MISSING",
            status=503,
        )

    if profile not in ALLOWED_PROFILES:
        profile = "driving-car"

    if len(points_lng_lat) < 2:
        raise ValueError("Необходимо минимум 2 точки маршрута.")

    normalized = [(float(pt[0]), float(pt[1])) for pt in points_lng_lat]
    cache_key = (tuple((round(lng, 5), round(lat, 5)) for lng, lat in normalized), profile)
    now = time.time()
    with _route_lock:
        entry = _route_cache.get(cache_key)
        if entry and (now - entry["timestamp"]) < ROUTE_CACHE_TTL_SECONDS:
            return {**entry["data"], "cached": True}

    pairs = [
        (normalized[i][1], normalized[i][0], normalized[i + 1][1], normalized[i + 1][0])
        for i in range(len(normalized) - 1)
    ]

    if len(pairs) == 1:
        segments = [_route_single_segment(*pairs[0], profile=profile, api_key=api_key)]
    else:
        with ThreadPoolExecutor(max_workers=min(4, len(pairs))) as pool:
            futures = [
                pool.submit(_route_single_segment, lat1, lng1, lat2, lng2, profile, api_key)
                for lat1, lng1, lat2, lng2 in pairs
            ]
            segments = [f.result() for f in futures]

    merged = _merge_segments(segments)
    if merged["distanceMeters"] <= 0.0:
        merged["distanceKm"] = 0

    result = {
        "distanceMeters": merged["distanceMeters"],
        "distanceKm": merged["distanceKm"],
        "durationSeconds": merged["durationSeconds"],
        "coordinates": merged["coordinates"],
        "viaPalanka": any(seg.get("viaPalanka") for seg in segments),
        "waypointsCount": len(normalized),
        "profile": profile,
        "provider": "openrouteservice",
    }

    with _route_lock:
        if len(_route_cache) >= ROUTE_CACHE_MAX_ITEMS:
            oldest_key = min(_route_cache, key=lambda k: _route_cache[k]["timestamp"])
            _route_cache.pop(oldest_key, None)
        _route_cache[cache_key] = {"timestamp": time.time(), "data": result}

    return {**result, "cached": False}


def calculate_ukraine_route(
    from_lat: float,
    from_lng: float,
    to_lat: float,
    to_lng: float,
    profile: str = "driving-car",
) -> dict:
    """Обратно совместимая обертка для маршрута из 2 точек."""
    return calculate_ukraine_multi_route([[from_lng, from_lat], [to_lng, to_lat]], profile=profile)


def _validate_coord(val, name: str, min_v: float, max_v: float) -> float:
    try:
        num = float(val)
    except (TypeError, ValueError):
        raise ValueError(f"Параметр '{name}' должен быть числом.")
    if not math.isfinite(num) or num < min_v or num > max_v:
        raise ValueError(f"Параметр '{name}' вне допустимого диапазона [{min_v}, {max_v}].")
    return num


def _parse_points_list(raw_points, field_name: str) -> list:
    if not isinstance(raw_points, list) or len(raw_points) < 2:
        raise ValueError(f"Параметр '{field_name}' должен содержать список минимум из 2 точек.")
    if len(raw_points) > 25:
        raise ValueError(f"Параметр '{field_name}' не должен превышать 25 точек.")
    parsed = []
    for idx, pt in enumerate(raw_points):
        if isinstance(pt, (list, tuple)) and len(pt) >= 2:
            lng = _validate_coord(pt[0], f"{field_name}[{idx}][0]", -180.0, 180.0)
            lat = _validate_coord(pt[1], f"{field_name}[{idx}][1]", -90.0, 90.0)
        elif isinstance(pt, dict):
            lng = _validate_coord(pt.get("lng"), f"{field_name}[{idx}].lng", -180.0, 180.0)
            lat = _validate_coord(pt.get("lat"), f"{field_name}[{idx}].lat", -90.0, 90.0)
        else:
            raise ValueError(f"Некорректный формат точки {field_name}[{idx}].")
        parsed.append([lng, lat])
    return parsed


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        path = getattr(self, "path", "")
        if not path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path in ("/api/health", "/healthz"):
            self._send_json(
                200,
                {
                    "status": "ok",
                    "orsConfigured": bool(os.environ.get("ORS_API_KEY", "").strip()),
                },
            )
            return

        if path in ("/api/fuel", "/api/fuel-price"):
            qs = urllib.parse.parse_qs(parsed.query)
            force = qs.get("refresh", ["0"])[0] in ("1", "true", "yes") or qs.get("force", ["0"])[0] in ("1", "true", "yes")
            data = get_diesel_price(force_refresh=force)
            self._send_json(200, data)
            return

        if path == "/api/route":
            qs = urllib.parse.parse_qs(parsed.query)
            try:
                profile = qs.get("profile", ["driving-car"])[0]
                if profile not in ALLOWED_PROFILES:
                    raise ValueError(f"Недопустимый profile: {profile}")
                raw_wp = qs.get("waypoints", [None])[0] or qs.get("coordinates", [None])[0]
                if raw_wp:
                    points = _parse_points_list(json.loads(raw_wp), "waypoints")
                else:
                    from_lat = _validate_coord(qs.get("fromLat", [None])[0], "fromLat", -90.0, 90.0)
                    from_lng = _validate_coord(qs.get("fromLng", [None])[0], "fromLng", -180.0, 180.0)
                    to_lat = _validate_coord(qs.get("toLat", [None])[0], "toLat", -90.0, 90.0)
                    to_lng = _validate_coord(qs.get("toLng", [None])[0], "toLng", -180.0, 180.0)
                    points = [[from_lng, from_lat], [to_lng, to_lat]]
            except (json.JSONDecodeError, ValueError) as exc:
                self._send_json(400, {"error": str(exc), "code": "INVALID_PARAMS"})
                return

            try:
                route = calculate_ukraine_multi_route(points, profile=profile)
                self._send_json(200, route)
            except RoutingError as err:
                self._send_json(
                    err.status,
                    {"error": err.message, "code": err.code, "details": err.details},
                )
            return

        # Защита исходника сервера и скрытых файлов от прямой отдачи как статики
        clean_path = urllib.parse.unquote(path)
        if clean_path.endswith(".py") or "/." in clean_path or clean_path.startswith("/."):
            self.send_error(404, "Not Found")
            return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/route":
            self._send_json(404, {"error": "Endpoint not found", "code": "NOT_FOUND"})
            return

        try:
            content_len = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            content_len = 0

        if content_len <= 0 or content_len > 65536:
            self._send_json(400, {"error": "Некорректный размер тела запроса.", "code": "INVALID_BODY"})
            return

        try:
            raw = self.rfile.read(content_len)
            payload = json.loads(raw.decode("utf-8"))
            if not isinstance(payload, dict):
                raise ValueError("Ожидался JSON-объект.")
            profile = payload.get("profile") or "driving-car"
            if profile not in ALLOWED_PROFILES:
                raise ValueError(f"Недопустимый profile: {profile}")

            if "waypoints" in payload and payload["waypoints"] is not None:
                points = _parse_points_list(payload["waypoints"], "waypoints")
            elif "coordinates" in payload and payload["coordinates"] is not None:
                points = _parse_points_list(payload["coordinates"], "coordinates")
            else:
                from_lat = _validate_coord(payload.get("fromLat"), "fromLat", -90.0, 90.0)
                from_lng = _validate_coord(payload.get("fromLng"), "fromLng", -180.0, 180.0)
                to_lat = _validate_coord(payload.get("toLat"), "toLat", -90.0, 90.0)
                to_lng = _validate_coord(payload.get("toLng"), "toLng", -180.0, 180.0)
                points = [[from_lng, from_lat], [to_lng, to_lat]]
        except (json.JSONDecodeError, ValueError) as exc:
            self._send_json(400, {"error": str(exc), "code": "INVALID_PARAMS"})
            return

        try:
            route = calculate_ukraine_multi_route(points, profile=profile)
            self._send_json(200, route)
        except RoutingError as err:
            self._send_json(
                err.status,
                {"error": err.message, "code": err.code, "details": err.details},
            )


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def run():
    os.chdir(DIRECTORY)
    with ReusableThreadingHTTPServer(("", PORT), Handler) as httpd:
        url = f"http://localhost:{PORT}"
        ors_state = "настроен" if os.environ.get("ORS_API_KEY", "").strip() else "НЕ ЗАДАН (ORS_API_KEY)"
        print("=====================================================")
        print("  Калькулятор доставки по Украине запущен!")
        print(f"  Адрес: {url}")
        print(f"  ORS_API_KEY: {ors_state}")
        print("  Нажмите Ctrl+C для остановки")
        print("=====================================================")
        if not os.environ.get("PORT") and not os.environ.get("RENDER"):
            try:
                webbrowser.open(url)
            except Exception:
                pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nСервер остановлен.")
            sys.exit(0)


if __name__ == "__main__":
    run()
