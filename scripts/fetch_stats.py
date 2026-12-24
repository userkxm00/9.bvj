#!/usr/bin/env python3
"""
جلب أرقام إنستغرام الحالية — باستخدام instaloader (مفتوح المصدر، 14k+ ★)
https://github.com/instaloader/instaloader

- يُشغَّل يومياً عبر GitHub Actions (شبكة غيت هوب — تصل لإنستغرام)
- عند فشل الجلب (حجب/حصري): يُبقي الأرقام القديمة ولا يفشل الووركفلو
- يحدّث src/data/stats.json → الووركفلو يرفع → الموقع يُعاد بناؤه تلقائياً
- اختياري: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY لتحديث الأرقام الحية أيضاً
"""
import datetime
import json
import os
import pathlib
import sys
import urllib.request

import instaloader

HANDLE = "9.bvj"
STATS_PATH = pathlib.Path("src/data/stats.json")


def upsert_supabase(value: dict) -> None:
    """تحديث جدول settings (الأرقام الحية) — اختياري إن وُجدت المفاتيح"""
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        return
    req = urllib.request.Request(
        f"{url.rstrip('/')}/rest/v1/settings",
        data=json.dumps({"key": "stats", "value": value, "updated_at": datetime.datetime.now(datetime.timezone.utc).isoformat()}).encode(),
        headers={
            "Content-Type": "application/json",
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Prefer": "resolution=merge-duplicates",
        },
        method="POST",
    )
    try:
        urllib.request.urlopen(req, timeout=20)
        print("supabase: settings updated ✓")
    except Exception as e:  # noqa: BLE001
        print(f"supabase: skipped ({e})")


def main() -> int:
    stats = json.loads(STATS_PATH.read_text(encoding="utf-8"))

    loader = instaloader.Instaloader(
        download_pictures=False,
        download_videos=False,
        download_video_thumbnails=False,
        download_comments=False,
        save_metadata=False,
        compress_json=False,
        quiet=True,
        max_connection_attempts=2,
    )

    followers = posts = None

    # الخط الأول: واجهة الويب العامة (بلا تسجيل دخول) — تعتمد عليها عدة مستودعات
    try:
        req = urllib.request.Request(
            f"https://www.instagram.com/api/v1/users/web_profile_info/?username={HANDLE}",
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
                "X-IG-App-ID": "936619743392459",
                "Accept": "*/*",
            },
        )
        user = json.load(urllib.request.urlopen(req, timeout=25))["data"]["user"]
        followers = int(user["follower_count"])
        posts = int(user["edge_owner_to_timeline_media"]["count"])
        print(" via web_profile_info ✓")
    except Exception as e:  # noqa: BLE001
        print(f" web_profile_info فشل ({type(e).__name__}) — نجرب instaloader")

    # الخط الثاني: instaloader (المستخدم المفضّل)
    if followers is None:
      try:
        profile = instaloader.Profile.from_username(loader.context, HANDLE)
        followers = int(profile.follower_count)
        posts = int(profile.mediacount)
      except Exception as e:  # noqa: BLE001 — الحجب الشائع: 429 / login required
        print(f"WARN: جلب إنستغرام فشل ({type(e).__name__}: {e}) — تُبقي الأرقام القديمة")
        stats["ig"]["lastFetch"] = f"blocked: {type(e).__name__} · {datetime.date.today().isoformat()}"
        STATS_PATH.write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return 0  # نجاح حتى لا يُوقف الووركفلو

    stats["ig"]["lastFetch"] = f"ok: {followers} · {datetime.date.today().isoformat()}"
    old_followers = stats["ig"]["followers"]
    stats["ig"]["followers"] = followers
    stats["ig"]["posts"] = posts
    stats["reach"] = followers + int(stats["tt"]["followers"])
    stats["updated"] = datetime.date.today().isoformat()
    STATS_PATH.write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f" followers: {old_followers} → {followers} | posts: {posts}")
    upsert_supabase(
        {
            "igFollowers": followers,
            "ttFollowers": stats["tt"]["followers"],
            "reach": stats["reach"],
            "topViews": stats["topViews"],
            "posts": posts,
            "updated": stats["updated"],
        }
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
