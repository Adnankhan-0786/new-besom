"""A small in-memory cache for answers that many page loads ask for (the drawings at the top of the pages
read yesterday's figures over all circles on every page open). Each answer is kept for TTL seconds."""
import time
from threading import Lock

TTL = 15 * 60
_store: dict[tuple, tuple[float, object]] = {}
_lock = Lock()


def cached(key: tuple, compute, ttl: int = TTL):
    now = time.time()
    with _lock:
        hit = _store.get(key)
        if hit and now - hit[0] < ttl:
            return hit[1]
    value = compute()
    with _lock:
        if len(_store) > 256:  # keep it small: drop the oldest half
            for k, _ in sorted(_store.items(), key=lambda kv: kv[1][0])[:128]:
                _store.pop(k, None)
        _store[key] = (now, value)
    return value
