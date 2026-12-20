# Digital Human Engine — Asset Inventory & Contract

Drop properly licensed, rigged, photogrammetry-quality `.glb` files into the folders below.
The engine validates each file's HTTP response and binary `glTF` magic bytes before loading,
so Vite's SPA fallback (`index.html`) is never mistaken for a valid model.

## Expected Paths (Currently Missing — Required for Replacement)

| Slot | Path | Purpose | Status |
| --- | --- | --- | --- |
| `architectMale.high` | `architect-male/high.glb` | Close-up (< 12 m) Reception / Studio Hero | **Missing** |
| `architectMale.medium` | `architect-male/medium.glb` | Mid-distance (12–30 m) LOD | **Missing** |
| `architectMale.low` | `architect-male/low.glb` | Distant (> 30 m) LOD | **Missing** |
| `designerFemale.high` | `designer-female/high.glb` | Close-up (< 12 m) Receptionist / Designer Hero | **Missing** |
| `designerFemale.medium` | `designer-female/medium.glb` | Mid-distance (12–30 m) LOD | **Missing** |
| `designerFemale.low` | `designer-female/low.glb` | Distant (> 30 m) LOD | **Missing** |
| Shared clips (optional) | `animations/human-animations.glb` | Compatible skeletal animation bank | **Missing** |

## Technical Requirements for Compatible GLBs

- **Format**: Binary glTF 2.0 (`.glb`), ideally Meshopt/Draco compressed, PBR textures (2K albedo, normal, metallic-roughness; skin/eyes/hair separated where possible).
- **Skeleton compatibility**: `high.glb`, `medium.glb`, and `low.glb` for a character must share equivalent bone names/rest pose.
- **Animation clip aliases supported**:
  - `Idle` (`Idle`, `idle`, `Breathing`, `Standing_Idle`)
  - `Walking` (`Walking`, `Walk`, `walking`)
  - `Talking` (`Talking`, `Talk`, `Conversation`)
  - `Standing` (`Standing`, `Idle`)
  - `Presenting` (`Presenting`, `Pointing`, `Talking`)
  - `Sitting` (`Sitting`, `Sit`, `Seated`)
- **Eye blinking morph targets auto-detected**:
  - ARKit: `eyeBlinkLeft` / `eyeBlinkRight`
  - Rocketbox: `AK_09_EyeBlinkLeft` / `AK_10_EyeBlinkRight`
  - Generic lowercase substring fallback matching `blink` + `left`/`right` (never fakes blinking by scaling the head).
- **Runtime behavior when files are missing**:
  - Existing Rocketbox studio characters remain active (zero broken/blank scenes, zero duplicate characters).
  - DevTools console logs the exact missing `.glb` paths once at startup.
  - Note: Rocketbox assets (`public/models/humans/*.glb`) are NOT MetaHuman/Renderpeople photogrammetry scans; placing true licensed scans here enables automatic drop-in replacement.
