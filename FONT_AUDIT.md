# Ajeebha V4 Font Audit

## Shipped family

`public/fonts` contains four local OTF files with metadata family `itf Ghroob`: Light 300, Regular 400, Medium 500, and Bold 700. CSS exposes them as `Ajeebha Ghroob`; gameplay prioritizes Medium/Bold and disables synthetic weights. Local loading avoids hotlinks and layout shifts.

## License decision

No original license file or independent permission evidence accompanies these files. Being present on the owner’s device or previously approved for V3 is not sufficient evidence for public commercial redistribution.

Status: **unknown / commercial release blocked**.

Required closure: obtain written evidence permitting web embedding and intended commercial distribution, or replace all four files with a close Arabic family under a compatible redistribution/webfont license, then update CSS, preload links, screenshots, manifest, and this audit. Until then the repository may be tested and deployed privately, but it must not receive commercial approval.
