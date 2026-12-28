# Verify native recall content

The 240-row ASCII fixture has a unique marker on row 121. Compare the
full response with the independent ripgrep output. For single-file
`-n`, also allow the exact filename-prefixed rendering. For 81-byte
`-nH` rows, also allow the observed first 80 source bytes plus three
dots. Preserve order, numbering and final newlines. Report byte parity
separately from matching a documented rendering.

Test a successful but empty replay, a wrong marker, missing rows and
permitted representations. Check all three verified Mac binaries.
No default pin, provider or profile changes are needed.
