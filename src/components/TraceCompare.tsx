"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  TRACE_VIEW_MODES,
  TRACE_ZOOM_LEVELS,
  traceViewClass,
  traceViewLabel,
  type TraceViewMode,
  type TraceZoom,
} from "@/lib/trace-view";

export function TraceCompare({
  originalSrc,
  svgMarkup,
  originalAlt = "Original raster",
  vectorCaption,
  emptyOriginal = "Upload an image to begin.",
  emptyVector = "Trace a file to compare paths.",
}: {
  originalSrc: string;
  svgMarkup: string;
  originalAlt?: string;
  vectorCaption: string;
  emptyOriginal?: string;
  emptyVector?: string;
}) {
  const [mode, setMode] = useState<TraceViewMode>("filled");
  const [zoom, setZoom] = useState<TraceZoom>(1);

  return (
    <div className="trace-compare">
      <div className="trace-toolbar" role="toolbar" aria-label="Trace preview controls">
        <div className="trace-toggle" role="group" aria-label="Vector view mode">
          {TRACE_VIEW_MODES.map((value) => (
            <button
              key={value}
              className={`btn ${mode === value ? "btn-accent" : "btn-ghost"}`}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
            >
              {traceViewLabel(value)}
            </button>
          ))}
        </div>
        <div className="trace-toggle" role="group" aria-label="Zoom">
          {TRACE_ZOOM_LEVELS.map((value) => (
            <button
              key={value}
              className={`btn ${zoom === value ? "btn-accent" : "btn-ghost"}`}
              type="button"
              aria-pressed={zoom === value}
              onClick={() => setZoom(value)}
            >
              {value}x
            </button>
          ))}
        </div>
      </div>
      <p className="muted trace-hint">
        Drag inside a pane to pan. Outlines show every traced path as a crisp stroke.
      </p>
      <div className="compare-grid">
        <figure>
          <figcaption className="muted">Original raster</figcaption>
          <PanViewport zoom={zoom}>
            {originalSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={originalSrc} alt={originalAlt} />
            ) : (
              <p className="muted trace-empty">{emptyOriginal}</p>
            )}
          </PanViewport>
        </figure>
        <figure>
          <figcaption className="muted">{vectorCaption}</figcaption>
          <PanViewport zoom={zoom} className={traceViewClass(mode)}>
            {svgMarkup ? (
              <div
                className="trace-svg"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : (
              <p className="muted trace-empty">{emptyVector}</p>
            )}
          </PanViewport>
        </figure>
      </div>
    </div>
  );
}

function PanViewport({
  zoom,
  className = "",
  children,
}: {
  zoom: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(
    null,
  );

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.scrollLeft = Math.max(0, (node.scrollWidth - node.clientWidth) / 2);
    node.scrollTop = Math.max(0, (node.scrollHeight - node.clientHeight) / 2);
  }, [zoom]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node) return;
    node.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: node.scrollLeft,
      top: node.scrollTop,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node || !drag.current) return;
    node.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
    node.scrollTop = drag.current.top - (event.clientY - drag.current.y);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const node = ref.current;
    if (node?.hasPointerCapture(event.pointerId)) {
      node.releasePointerCapture(event.pointerId);
    }
    drag.current = null;
  }

  return (
    <div
      ref={ref}
      className={`zoom-stage pan-stage ${className}`.trim()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="pan-inner" style={{ width: `${zoom * 100}%` }}>
        {children}
      </div>
    </div>
  );
}
