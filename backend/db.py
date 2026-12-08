"""Oracle connection pool and a helper to run one query.

Uses python-oracledb in thin mode, so no Oracle Client needs to be installed. An old database (11g and
earlier, error DPY-3010 / DPY-3015) needs thick mode: install Oracle Instant Client and set ORACLE_CLIENT_DIR.
"""
import logging
from contextlib import contextmanager

from .config import get_settings

log = logging.getLogger(__name__)
_pool = None


class DatabaseError(Exception):
    """The database could not be reached or a query failed. The message is safe to show: it carries only
    the Oracle error code (e.g. ORA-01017), never the host, user or driver text. Details go to the log."""


def _code(e: Exception) -> str:
    import socket

    if isinstance(e, socket.gaierror):
        return "network error: the server name in ORACLE_DSN was not found. Check the DSN and that VPN is on"
    if isinstance(e, ConnectionRefusedError):
        return "network error: the server refused the connection. Check the port in ORACLE_DSN"
    if isinstance(e, (TimeoutError, socket.timeout)):
        return "network error: the server did not answer. Check VPN / firewall"
    if isinstance(e, OSError):
        return f"network error: {type(e).__name__}"
    err = e.args[0] if e.args else None
    return getattr(err, "full_code", "") or "unknown error"


def _get_pool():
    global _pool
    if _pool is None:
        import oracledb

        s = get_settings()
        if not (s.oracle_user and s.oracle_password and s.oracle_dsn):
            raise DatabaseError("ORACLE_USER, ORACLE_PASSWORD and ORACLE_DSN must be set in backend/.env.")
        if s.oracle_client_dir:  # thick mode, once per process
            try:
                oracledb.init_oracle_client(lib_dir=s.oracle_client_dir)
                log.info("Oracle Client loaded (thick mode)")
            except oracledb.Error as e:
                log.error("Could not load Oracle Client from ORACLE_CLIENT_DIR: %s", e)
                raise DatabaseError(f"Could not load Oracle Client from ORACLE_CLIENT_DIR ({_code(e)}).") from e
        try:
            _pool = oracledb.create_pool(
                user=s.oracle_user, password=s.oracle_password, dsn=s.oracle_dsn,
                min=s.pool_min, max=s.pool_max, increment=1,
                getmode=oracledb.POOL_GETMODE_TIMEDWAIT, wait_timeout=10000,
            )
            log.info("Oracle pool ready")
        except (oracledb.Error, OSError) as e:
            log.error("Could not create the Oracle pool: %s", e)
            raise DatabaseError(f"Could not connect to the database ({_code(e)}). The backend window has the details.") from e
    return _pool


@contextmanager
def connection():
    import oracledb

    pool = _get_pool()
    try:
        conn = pool.acquire()
    except (oracledb.Error, OSError) as e:  # OSError: e.g. the host in ORACLE_DSN cannot be found
        log.error("Could not get a connection: %s", e)
        raise DatabaseError(f"Could not connect to the database ({_code(e)}). The backend window has the details.") from e
    conn.call_timeout = get_settings().query_timeout_seconds * 1000
    try:
        yield conn
    finally:
        pool.release(conn)


def fetch_all(sql: str, params: dict, max_rows: int | None = None) -> list[dict]:
    """Runs a SELECT with bind parameters. Returns rows as {COLUMN_NAME: value}."""
    import oracledb

    with connection() as conn:
        try:
            cur = conn.cursor()
            # fetch 1000 rows per round trip (the default is 100), so big answers come back quickly
            cur.arraysize = 1000
            cur.prefetchrows = 1000
            cur.execute(sql, params)
            names = [d[0] for d in cur.description]
            rows = cur.fetchmany(max_rows) if max_rows else cur.fetchall()
        except oracledb.Error as e:
            log.error("Query failed: %s", e)
            raise DatabaseError(f"The database query failed ({_code(e)}). The backend window has the details.") from e
    return [dict(zip(names, r)) for r in rows]


def ping() -> None:
    fetch_all("SELECT 1 AS OK FROM DUAL", {})


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None
