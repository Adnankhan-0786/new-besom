"""A small in-memory cache for answers that many page loads ask for (the drawings at the top of the pages
read yesterday's figures over all circles on every page open). Each answer is kept for TTL seconds.
When the same answer is asked for again while it is still being worked out (the drawing and an Analyse for the
same day, or two people opening the page), the second request waits for the first instead of running the query
again, so the database does the work once."""
import time
from threading import Event, Lock

TTL = 15 * 60
_store: dict[tuple, tuple[float, object]] = {}
_running: dict[tuple, Event] = {}
_lock = Lock()


def cached(key: tuple, compute, ttl: int = TTL):
    while True:
        with _lock:
            hit = _store.get(key)
            if hit and time.time() - hit[0] < ttl:
                return hit[1]
            busy = _running.get(key)
            if busy is None:
                done = _running[key] = Event()
                break
        busy.wait()  # someone else is reading it; then look in the store again (if they failed, try ourselves)
    try:
        value = compute()
        with _lock:
            if len(_store) > 256:  # keep it small: drop the oldest half
                for k, _ in sorted(_store.items(), key=lambda kv: kv[1][0])[:128]:
                    _store.pop(k, None)
            _store[key] = (time.time(), value)
        return value
    finally:
        with _lock:
            _running.pop(key, None)
        done.set()
