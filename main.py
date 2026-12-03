import json
import decky
from pathlib import Path

class Plugin:
    def _read_settings(self):
        path = Path(decky.DECKY_PLUGIN_SETTINGS_DIR) / "settings.json"
        try:
            data = json.loads(path.read_text())
            if isinstance(data, dict):
                return data
        except (OSError, ValueError):
            pass
        return {}

    def _write_settings(self, settings):
        path = Path(decky.DECKY_PLUGIN_SETTINGS_DIR) / "settings.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix(".tmp")
        temp.write_text(json.dumps(settings))
        temp.replace(path)

    async def _main(self):
        decky.logger.info("DeckScapes started")

    async def get_enabled(self):
        return self._read_settings().get("enabled", False) is True

    async def set_enabled(self, enabled: bool):
        settings = self._read_settings()
        settings["enabled"] = enabled
        self._write_settings(settings)
        return True

    async def get_intensity(self):
        try:
            return max(10, min(100, int(
                self._read_settings().get("intensity", 50)
            )))
        except (TypeError, ValueError):
            return 50

    async def set_intensity(self, intensity: int):
        settings = self._read_settings()
        settings["intensity"] = max(10, min(100, intensity))
        self._write_settings(settings)
        return True

    def _normalize_lights(self, value):
        defaults = {
            "enabled": False,
            "bulb": "incandescent",
            "style": "scalloped",
            "palette": "multi",
            "sequence": "steady",
            "speed": "normal",
            "brightness": 100,
            "preset": "custom"
        }

        if not isinstance(value, dict):
            return defaults

        allowed = {
            "bulb": ["incandescent", "c9", "led", "fairy"],
            "style": ["scalloped", "roof", "natural"],
            "palette": ["multi", "warm", "redgreen", "ice"],
            "sequence": [
                "steady", "alternating", "fade",
                "chase", "breathing", "twinkle"
            ],
            "speed": ["normal", "fast"],
            "preset": [
                "custom", "vintage", "wonderland", "magic"
            ]
        }

        defaults["enabled"] = value.get("enabled") is True

        for key, options in allowed.items():
            if value.get(key) in options:
                defaults[key] = value[key]

        try:
            defaults["brightness"] = max(
                10, min(100, int(value.get("brightness", 100)))
            )
        except (TypeError, ValueError, OverflowError):
            pass

        return defaults

    async def get_lights_settings(self):
        return self._normalize_lights(
            self._read_settings().get("christmas_lights", {})
        )

    async def set_lights_settings(self, value):
        settings = self._read_settings()
        settings["christmas_lights"] = self._normalize_lights(value)
        self._write_settings(settings)
        return True

    def _normalize_frost(self, value):
        if not isinstance(value, dict):
            value = {}

        result = {
            "enabled": value.get("enabled") is True,
            "intensity": 40
        }

        try:
            result["intensity"] = max(
                10, min(100, int(value.get("intensity", 40)))
            )
        except (TypeError, ValueError, OverflowError):
            pass

        return result

    async def get_frost_settings(self):
        return self._normalize_frost(
            self._read_settings().get("screen_frost", {})
        )

    async def set_frost_settings(self, value):
        settings = self._read_settings()
        settings["screen_frost"] = self._normalize_frost(value)
        self._write_settings(settings)
        return True

    async def _unload(self):
        pass
