import React, { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface BarcodeImageProps {
  value: string;
  format?: "CODE128" | "EAN13" | "UPC" | "CODE39";
  width?: number;       // width of a single bar in pixels
  height?: number;      // height of the barcode in pixels
  displayValue?: boolean;
  fontSize?: number;
  margin?: number;
  lineColor?: string;
  background?: string;
  className?: string;
}

export default function BarcodeImage({
  value,
  format = "CODE128",
  width = 1.5,
  height = 45,
  displayValue = false,
  fontSize = 11,
  margin = 2,
  lineColor = "#000000",
  background = "transparent",
  className = "",
}: BarcodeImageProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format,
          width,
          height,
          displayValue,
          fontSize,
          margin,
          background,
          lineColor,
        });
      } catch (err) {
        console.error("JsBarcode generation failure:", err);
      }
    }
  }, [value, format, width, height, displayValue, fontSize, margin, lineColor, background]);

  return <svg ref={svgRef} className={`mx-auto ${className}`} id={`barcode-svg-${value}`} />;
}
