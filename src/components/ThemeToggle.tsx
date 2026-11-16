import { ToggleButton, ToggleButtonGroup } from "@mui/material"

import BrightnessAutoOutlined from "@mui/icons-material/BrightnessAutoOutlined"
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined"
import LightModeOutlined from "@mui/icons-material/LightModeOutlined"

import { useThemeMode, type ThemeMode } from "../theme/ThemeModeProvider"

const options: {
  mode: ThemeMode
  label: string
  icon: typeof LightModeOutlined
}[] = [
  { mode: "light", label: "Light", icon: LightModeOutlined },
  { mode: "dark", label: "Dark", icon: DarkModeOutlined },
  { mode: "auto", label: "Auto", icon: BrightnessAutoOutlined },
]

export default function ThemeToggle() {
  const { mode, setMode } = useThemeMode()

  return (
    <ToggleButtonGroup
      className="theme-toggle"
      exclusive
      size="small"
      value={mode}
      aria-label="Theme"
      onChange={(_event, value: ThemeMode | null) => {
        if (value) setMode(value)
      }}
    >
      {options.map(({ mode: option, label, icon: Icon }) => (
        <ToggleButton
          key={option}
          value={option}
          aria-label={label}
          aria-pressed={mode === option}
        >
          <Icon sx={{ fontSize: 20 }} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}
