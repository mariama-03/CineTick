import { QRCodeSVG } from "qrcode.react";

function QRDisplay({ value, siege }) {
  return (
    <div className="text-center">
      <div className="bg-white p-3 rounded-lg inline-block">
        <QRCodeSVG value={value} size={144} level="M" />
      </div>
      <p className="text-xs text-[#F5A623] font-semibold mt-2">Siège {siege}</p>
    </div>
  );
}

export default QRDisplay;
