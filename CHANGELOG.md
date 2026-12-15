# CHIXUS Changelog

All notable CHIXUS product releases are documented here.

## [1.27.1] - 2026-12-15

### Bug fixes
- Fixed Qorvex's typing state from blocking messages to other contacts while an AI response is being generated. The typing lock now applies only to the active Qorvex conversation.
- Improved Inspect error handling so API, quota, and availability errors are preserved instead of being obscured by generic fallback handling.
- Corrected inconclusive Inspect scan persistence so an inconclusive result is not recorded or counted as a confirmed fault detection.

### Inspection and performance improvements
- Reduced live camera-stream data usage by lowering frame frequency, image dimensions, and JPEG quality.
- Removed timer-driven optical-filter cycling. Live filter selection now responds to AI recommendations received from the inspection stream.
- Added structured AI optical-analysis fields for recommended filter and rationale, confidence-qualified detection regions, and whether another optical pass is recommended.

### Release metadata
- Updated the frontend release version from 1.27.0 to 1.27.1.
- The About CHIXUS technical details and release notes now read the version from `package.json`, avoiding a stale hardcoded platform version.
- The build script generates `public/version.json` from the package version.

> Note: `needs_additional_optical_pass` is a recommendation returned by the AI analysis; it does not itself trigger a second optical pass.
