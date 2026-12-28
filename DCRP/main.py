import os
import sys
import time

from pypresence import Presence


os.environ["TK_SILENCE_DEPRECATION"] = "1"


VERIFIED_BADGE = "https://media.tenor.com/WQ67K3ynhV0AAAAM/verified.gif"

DEFAULT_BUTTONS = [
    {"label": "X (Twitter)", "url": "https://x.com/noyuehere"},
    {
        "label": "Favorite Video",
        "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
]

ANIME_BUTTONS = [
    {"label": "My Watchlist", "url": "https://www.notion.so/Anime-Tracker-2c54710d874e80d1a9aaefeb0ab8e97f?source=copy_link"},
    {"label": "AniList", "url": "https://anilist.co/"},
]

STUDYING_BUTTONS = [
    {"label": "Playlist", "url": "https://open.spotify.com/playlist/6hM3FDwbUv7arK4vlITHxW?si=e0f0445532fa4524"},
    {
        "label": "Like Physics?",
        "url": "https://en.wikipedia.org/wiki/Physics",
    },
]

GAMING_BUTTONS = [
    {"label": "Genshin Impact", "url": "https://genshin.hoyoverse.com/en/home?af_adset=1"},
    {"label": "osu!", "url": "https://osu.ppy.sh"},
]

JUST_ONLINE_BUTTONS = [
    {"label": "Playlist", "url": "https://open.spotify.com/playlist/5o1HH2BjFQZPTsKe5l1pAc?si=02fd87d23d854eb5"},
    {"label": "X", "url": "https://x.com/noyuehere"},
]

CODING_BUTTONS = [
    {"label": "GitHub", "url": "https://github.com/urnotdeva"},
    {"label": "Portfolio", "url": "https://urnotdeva.com/"},
]

RECORDING_BUTTONS = [
    {"label": "月", "url": "https://youtube.com/@noyuehere"},
    {"label": "月 likes アニメ", "url": "https://youtube.com/yuelikesanime"},
]

MIKU_BUTTONS = [
    {
        "label": "Miku Wiki",
        "url": "https://en.wikipedia.org/wiki/Hatsune_Miku",
    },
    {
        "label": "Miku Song",
        "url": "https://youtu.be/_-2dIuV34cs",
    },
]

MIKU_LARGE_IMAGE = "https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3N4eTJ2NWtnMnRjcTVsenpyNnlpMGNkaTQzbnFmZzVna3A2aWhpeSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/WT8HsfAgXNWqA/200.webp"
MIKU_ACTIVITY_PRESETS = {
    "1": {
        "label": "Watching anime",
        "details": "Watching anime with Miku",
        "state": "Anime time",
    },
    "2": {
        "label": "Studying",
        "details": "Studying with Miku",
        "state": "Focused and learning",
    },
    "3": {
        "label": "Gaming",
        "details": "Gaming with Miku",
        "state": "In a game session",
    },
    "4": {
        "label": "Just online",
        "details": "Just online with Miku",
        "state": "Online and active",
    },
    "5": {
        "label": "Coding",
        "details": "Coding with Miku",
        "state": "Writing code",
    },
    "6": {
        "label": "Recording",
        "details": "Recording with Miku",
        "state": "Capturing something cool",
    },
    "7": {
        "label": "Just Miku",
        "details": "Just Miku",
        "state": "Miku vibes",
    },
}

PROFILE_CONFIG = {
    "watching_anime": {
        "label": "Watching anime",
        "client_id": "1509458903233073333",
        "default_details": "Watching anime",
        "default_state": "Just chilling and online",
        "default_large_image": "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExc3FobXpkOWM4ajI0NW9zYnplcnEyZWYzYTB6MDU1eDNnNzZ2eDNoNiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/riAnEhoDPDs9gwZ6bm/giphy.webp",
        "default_large_text": "Chilling...",
        "buttons": ANIME_BUTTONS,
    },
    "miku": {
        "label": "Miku",
        "client_id": "1510294618808389742",
        "default_details": "Hatsune Miku",
        "default_state": "Just chilling and online",
        "default_large_image": MIKU_LARGE_IMAGE,
        "default_large_text": "Miku",
        "buttons": MIKU_BUTTONS,
    },
    "studying": {
        "label": "Studying",
        "client_id": "1509459074868318300",
        "default_details": "Focusing hard",
        "default_state": "Studying / Do Not Disturb",
        "default_large_image": "https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExZDZkeHpxd3RkODVpOHk3dmU1ZTc3NzZjZDNwdG9yazhodzh3OWVwMiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/fhAwk4DnqNgw8/giphy.webp",
        "default_large_text": "Grinding",
        "buttons": STUDYING_BUTTONS,
    },
    "gaming": {
        "label": "Gaming",
        "client_id": "1509459420730359829",
        "default_details": "Gaming time",
        "default_state": "Playing Games",
        "default_large_image": "https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExaWhwOXJzZWlzODNwenEzYnZ1bWJzbTg2b3o4a2RnaXF1ODJ3MjJxMSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/2x4b4X7yUnmww/200.webp",
        "default_large_text": "Gaming",
        "buttons": GAMING_BUTTONS,
    },
    "just_online": {
        "label": "Just online",
        "client_id": "1509459231881953320",
        "default_details": "Just chilling and online",
        "default_state": "Active / Idle",
        "default_large_image": "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExYTN1emVtdmg1N2ZveDB4NXE1Mm1tZHY1NHN0MnJhN2YxMGN4enpuOSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/n9j743yPQ5pg4/200.webp",
        "default_large_text": "Online",
        "buttons": JUST_ONLINE_BUTTONS,
    },
    "coding": {
        "label": "Coding",
        "client_id": "1509459568671854652",
        "default_details": "Writing code",
        "default_state": "Focused on a project",
        "default_large_image": "https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExbW1sZzBtcG1uNXRmY3JyaGxod3l0b2p1bDFlNnR5M3p6NnZ1czV6aiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/13HgwGsXF0aiGY/200.webp",
        "default_large_text": "Coding",
        "buttons": CODING_BUTTONS,
    },
    "recording": {
        "label": "Recording",
        "client_id": "1509505922664370186",
        "default_details": "Recording",
        "default_state": "Recording video",
        "default_large_image": "https://media1.giphy.com/media/v1.Y2lkPTZjMDliOTUyNXcyeWdkOHEzdmdzN2cxamNrd2kwNXMxdWpybjZzcmExN2U4cWptYSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/hEFAf3C5wniZEqRtbx/200.gif",
        "default_large_text": "Recording",
        "buttons": RECORDING_BUTTONS,
    },
}

ANIME_PRESETS = {
    "1": {
        "label": "Enter manually",
    },
    "2": {
        "label": "One Piece",
        "details": "Watching One Piece",
        "state": "Pirates and adventure",
        "image": "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExN2Z2bWh3bWZnbW4wbDNuZ3Jza2J5MmV4c2w3a2J0Y2ZvaW1kZG4zaiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/1yMvhR4M47Okw4n8tt/giphy.webp",
    },
    "3": {
        "label": "Naruto",
        "details": "Watching Naruto",
        "state": "Shinobi time",
        "image": "https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExZ2VnMmZ0ODBydGx0c2F5dDNhZmd5a2Rzd3VvZ2VqN3d3aDExb3l1NSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0MYt5jPR6QX5pnqM/giphy.webp",
    },
    "4": {
        "label": "Default anime GIF",
        "details": "Watching anime",
        "state": "Just chilling and online",
        "image": "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExc3FobXpkOWM4ajI0NW9zYnplcnEyZWYzYTB6MDU1eDNnNzZ2eDNoNiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/riAnEhoDPDs9gwZ6bm/giphy.webp",
    },
}

GAME_PRESETS = {
    "1": {
        "label": "Genshin Impact",
        "details": "Exploring Teyvat",
        "state": "Playing Genshin Impact",
        "large_image": "https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExNGVvYm8zNXN6cjh5dTU2OGQ2cnZnczNzcmx0bWVqaTd4bWllcTl0ZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/ywEVNoyrWhXqDU44zG/200.webp",
        "large_text": "Genshin Impact",
    },
    "2": {
        "label": "Rocket League",
        "details": "Hitting trickshots",
        "state": "Playing Rocket League",
        "large_image": "https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExdDIzYnpmdHZpOGYzdDVqcWNvZXJpaHV4MHc1em1mb2lyMnZ3cWMxZyZlcD12MV9naWZzX3NlYXJjaCZjdD1n/M6v9InwhuPxx3ivtHX/200.webp",
        "large_text": "Rocket League",
    },
    "3": {
        "label": "Other Game",
        "details": "Random Game",
        "state": "Playing Games",
        "large_image": "https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExaWhwOXJzZWlzODNwenEzYnZ1bWJzbTg2b3o4a2RnaXF1ODJ3MjJxMSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/2x4b4X7yUnmww/200.webp",
        "large_text": "Gaming",
    },
}


def prompt_value(message, default=None):
    while True:
        prompt = message
        if default is not None and default != "":
            prompt += f" [{default}]"
        prompt += ": "
        value = input(prompt).strip()
        if value:
            return value
        if default is not None:
            return default
        print("Value cannot be empty.")


def build_default_config(profile_key):
    profile = PROFILE_CONFIG[profile_key]
    return {
        "client_id": profile["client_id"],
        "details": profile["default_details"],
        "state": profile["default_state"],
        "large_image": profile["default_large_image"],
        "large_text": profile["default_large_text"],
        "buttons": profile["buttons"],
    }


def get_profile_selection():
    print("=" * 40)
    print("      DISCORD CUSTOM RPC PROFILE MENU      ")
    print("=" * 40)
    profile_keys = list(PROFILE_CONFIG.keys())
    for index, profile_key in enumerate(profile_keys, start=1):
        print(f"{index}. {PROFILE_CONFIG[profile_key]['label']}")
    print("-" * 40)

    while True:
        choice = input(f"Select a profile number (1-{len(profile_keys)}): ").strip()
        if choice.isdigit() and 1 <= int(choice) <= len(profile_keys):
            return profile_keys[int(choice) - 1]
        print(
            "Invalid choice. Please enter "
            + ", ".join(str(index) for index in range(1, len(profile_keys) + 1))
            + "."
        )


def get_miku_selection():
    print("\n" + "-" * 40)
    print("           SELECT MIKU ACTIVITY           ")
    print("-" * 40)
    for choice, preset in MIKU_ACTIVITY_PRESETS.items():
        print(f"{choice}. {preset['label']}")
    print("-" * 40)

    while True:
        choice = input("Select a Miku activity number (1-7): ").strip()
        preset = MIKU_ACTIVITY_PRESETS.get(choice)
        if preset is None:
            print("Invalid choice. Please enter 1, 2, 3, 4, 5, 6, or 7.")
            continue

        return {
            "details": preset["details"],
            "state": preset["state"],
            "large_image": MIKU_LARGE_IMAGE,
            "large_text": "Miku",
            "buttons": MIKU_BUTTONS,
        }


def get_anime_selection():
    print("\n" + "-" * 40)
    print("           SELECT YOUR ANIME           ")
    print("-" * 40)
    for choice, preset in ANIME_PRESETS.items():
        print(f"{choice}. {preset['label']}")
    print("-" * 40)

    while True:
        choice = input("Select an anime number (1-4): ").strip()
        preset = ANIME_PRESETS.get(choice)
        if preset is None:
            print("Invalid choice. Please enter 1, 2, 3, or 4.")
            continue

        if choice == "1":
            anime_name = prompt_value("Anime name")
            details = prompt_value(
                "Details shown in Discord", default=f"Watching {anime_name}"
            )
            state = prompt_value("State shown in Discord", default="Anime time")
            image = prompt_value("GIF or image URL")
            text = prompt_value("Image hover text", default=anime_name)
            return {
                "details": details,
                "state": state,
                "large_image": image,
                "large_text": text,
            }

        anime_name = prompt_value("Anime name", default=preset["label"])
        details = prompt_value("Details shown in Discord", default=preset["details"])
        state = prompt_value("State shown in Discord", default=preset["state"])
        image = prompt_value("GIF or image URL", default=preset["image"])
        text = prompt_value("Image hover text", default=anime_name)
        return {
            "details": details,
            "state": state,
            "large_image": image,
            "large_text": text,
        }


def get_game_selection():
    print("\n" + "-" * 40)
    print("            SELECT YOUR GAME            ")
    print("-" * 40)
    for choice, preset in GAME_PRESETS.items():
        print(f"{choice}. {preset['label']}")
    print("-" * 40)

    while True:
        choice = input("Select a game number (1-3): ").strip()
        preset = GAME_PRESETS.get(choice)
        if preset is None:
            print("Invalid choice. Please enter 1, 2, or 3.")
            continue

        if choice == "3":
            return {
                "details": preset["details"],
                "state": preset["state"],
                "large_image": preset["large_image"],
                "large_text": preset["large_text"],
            }

        details = prompt_value("Details shown in Discord", default=preset["details"])
        state = prompt_value("State shown in Discord", default=preset["state"])
        return {
            "details": details,
            "state": state,
            "large_image": preset["large_image"],
            "large_text": prompt_value(
                "Image hover text", default=preset["large_text"]
            ),
        }


def get_final_config(profile_key):
    config = build_default_config(profile_key)

    if profile_key == "watching_anime":
        config.update(get_anime_selection())
    elif profile_key == "miku":
        config.update(get_miku_selection())
    elif profile_key == "gaming":
        config.update(get_game_selection())

    return config


def main():
    profile_key = get_profile_selection()
    config = get_final_config(profile_key)

    try:
        rpc = Presence(config["client_id"], pipe=0)
        rpc.connect()
        start_time = time.time()

        print("\n" + "=" * 40)
        print("Discord Rich Presence successfully activated!")
        print(f"Status: {config['details']} - {config['state']}")
        print("Press Ctrl+C to close and exit.")
        print("=" * 40)

        while True:
            rpc.update(
                details=config["details"],
                state=config["state"],
                start=start_time,
                large_image=config.get("large_image"),
                large_text=config.get("large_text"),
                small_image=config.get("small_image", VERIFIED_BADGE),
                small_text=config.get("small_text", "Verified Status"),
                buttons=config.get("buttons"),
            )
            time.sleep(15)

    except KeyboardInterrupt:
        print("\nDisconnecting Rich Presence status client...")
        try:
            rpc.close()
        except Exception:
            pass
        print("Goodbye!")
        sys.exit(0)
    except Exception as e:
        print(f"\n[ERROR] Connection failed: {e}")
        print("1. Please ensure your Desktop Discord client is completely open.")
        print("2. If it is open, try restarting Discord and run this script again.")


if __name__ == "__main__":
    main()
