// src/components/Watermark.jsx
export default function Watermark() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-50 opacity-5 select-none">
      {/* your background / svg / image here */}
      {/* <img src="/watermark.svg" alt="" className="w-full h-full object-contain" /> */}
    </div>
  );
}
