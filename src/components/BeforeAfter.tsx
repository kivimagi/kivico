"use client";

import { useEffect, useRef, useState } from "react";

const ART = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
  <rect width="320" height="320" fill="#f4f0e6"/>
  <circle cx="160" cy="160" r="108" fill="#e23b2f"/>
  <rect x="92" y="92" width="136" height="136" rx="18" fill="#141414"/>
  <path d="M118 198V122h28c18 0 30 9 30 24 0 10-6 18-16 21l28 31h-24l-24-28h-6v28h-16Zm16-42h10c7 0 11-3 11-8s-4-8-11-8h-10v16Z" fill="#f4f0e6"/>
  <circle cx="246" cy="74" r="10" fill="#1f5c57"/>
  <path d="M48 250c28-34 62-34 90 0" stroke="#1f5c57" stroke-width="8" fill="none"/>
</svg>`;

export function BeforeAfter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [split, setSplit] = useState(52);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const image = new Image();
    image.onload = () => {
      const tiny = document.createElement("canvas");
      tiny.width = 42;
      tiny.height = 42;
      const tctx = tiny.getContext("2d");
      if (!tctx) return;
      tctx.drawImage(image, 0, 0, 42, 42);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tiny, 0, 0, canvas.width, canvas.height);
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ART)}`;
  }, []);

  return (
    <div className="compare" style={{ ["--split" as string]: `${split}%` }}>
      <canvas ref={canvasRef} width={640} height={640} aria-label="Pixelated raster input" />
      <div className="after">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(ART)}`}
          alt="Crisp vector output"
        />
      </div>
      <div className="handle" />
      <div className="labels">
        <span>Raster</span>
        <span>Vector</span>
      </div>
      <input
        type="range"
        min={4}
        max={96}
        value={split}
        aria-label="Compare raster and vector"
        onChange={(event) => setSplit(Number(event.target.value))}
      />
    </div>
  );
}
