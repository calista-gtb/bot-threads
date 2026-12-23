"""
Auto Like Service
=================
Memeriksa apakah bot harus melakukan like pada postingan baru dari akun lain.

BATASAN API THREADS:
- Threads API resmi TIDAK menyediakan feed publik / timeline akun lain.
- Threads API resmi TIDAK menyediakan endpoint untuk like postingan orang lain.
- Referensi: https://developers.facebook.com/documentation/threads/reference

Karena keterbatasan ini, service ini saat ini hanya melakukan:
1. Membaca status auto_like dari DB.
2. Mengambil postingan akun sendiri (satu-satunya feed yang tersedia via API).
3. Mendeteksi apakah postingan milik sendiri atau bukan, dan mencatat log.
4. Menandai postingan yang "siap diproses" sebagai persiapan integrasi masa depan.

Ketika Threads API menambahkan dukungan like atau feed publik, implementasi
penuh bisa ditambahkan di fungsi `process_post_for_like` tanpa mengubah struktur ini.
"""

from app.core.logger import get_logger
from app.services.threads_service import get_threads_posts

logger = get_logger("auto_like")


async def run_auto_like_cycle(
    threads_user_id: str,
    username: str,
    access_token: str,
    dry_run: bool = True,
) -> dict:
    """
    Jalankan satu siklus Auto Like.

    Parameters
    ----------
    threads_user_id : str
        ID akun Threads yang sedang login.
    username : str
        Username akun (untuk perbandingan kepemilikan postingan).
    access_token : str
        Token OAuth akun.
    dry_run : bool
        True  → hanya log, tidak melakukan like sungguhan.
        False → (belum tersedia — menunggu dukungan API Threads).

    Returns
    -------
    dict
        Ringkasan siklus: jumlah postingan diperiksa, dilewati, siap diproses.
    """
    logger.info("🤖 Auto Like aktif | user=%s (@%s) | dry_run=%s",
                threads_user_id, username, dry_run)

    summary = {
        "checked":   0,
        "skipped_own": 0,
        "ready":     0,
        "liked":     0,
        "errors":    [],
    }

    # ── Ambil postingan yang tersedia via API ──────────────────────────────
    # Catatan: saat ini hanya postingan milik sendiri yang bisa diambil.
    # Feed publik belum tersedia di Threads API tanpa App Review.
    try:
        posts = await get_threads_posts(threads_user_id, access_token, limit=20)
    except Exception as exc:
        msg = f"Gagal mengambil postingan: {exc}"
        logger.error("❌ Auto Like gagal mengambil postingan | user=%s | error=%s",
                     threads_user_id, exc)
        summary["errors"].append(msg)
        return summary

    logger.info("📋 Mendeteksi postingan baru | user=%s | jumlah=%d",
                threads_user_id, len(posts))

    for post in posts:
        summary["checked"] += 1
        post_id       = post.get("id", "unknown")
        post_username = post.get("username") or username  # API returns username when available

        # Deteksi kepemilikan
        is_own = (post_username.lower() == username.lower())

        if is_own:
            logger.info("⏭️  Post dilewati karena milik akun sendiri | post=%s @%s",
                        post_id, post_username)
            summary["skipped_own"] += 1
            continue

        # Postingan dari akun lain — catat sebagai siap diproses
        logger.info("✅ Post siap diproses untuk like | post=%s @%s",
                    post_id, post_username)
        summary["ready"] += 1

        if not dry_run:
            # Implementasi like akan ditambahkan di sini ketika Threads API
            # resmi mendukung operasi like pada postingan orang lain.
            logger.warning(
                "⚠️  Like pada postingan orang lain belum didukung Threads API resmi | post=%s",
                post_id,
            )

    logger.info(
        "📊 Siklus selesai | user=%s | diperiksa=%d | dilewati=%d | siap=%d | liked=%d",
        threads_user_id,
        summary["checked"],
        summary["skipped_own"],
        summary["ready"],
        summary["liked"],
    )
    return summary
