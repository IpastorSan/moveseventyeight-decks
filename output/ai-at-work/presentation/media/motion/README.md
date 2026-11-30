# Code-made clips

`code-sifon.mp4` and `code-informe.mp4` in the parent folder are rendered from these sketches with the
`js-motion-video` skill (every frame is a pure function of time). To change the report's numbers, edit
`FOLLOWERS` and `KPIS` in `informe/sketch.js`, then:

```bash
S=~/.claude/skills/js-motion-video/scripts
node $S/render.mjs informe/sketch.js --mp4 out/informe.mp4
ffmpeg -i out/informe.mp4 -an -vf scale=1280:-2 -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart ../code-informe.mp4
```
