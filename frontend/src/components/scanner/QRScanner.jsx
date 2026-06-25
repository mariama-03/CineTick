import { useRef, useEffect, useCallback } from "react";
import Webcam from "react-webcam";
import jsQR from "jsqr";

// QRScanner — capture la vidéo de la caméra et décode les QR codes via jsQR.
// Props :
//   onScan : function(uuid) — appelée avec l'UUID décodé à chaque détection
//   actif  : bool — active/désactive la boucle de scan (pause pendant traitement)
const QRScanner = ({ onScan, actif = true }) => {
  const webcamRef  = useRef(null);
  const lastScan   = useRef(0);
  const intervalRef = useRef(null);

  const capture = useCallback(() => {
    // Anti-double-scan : ignorer les détections pendant 3 secondes après un scan
    if (Date.now() - lastScan.current < 3000) return;

    const video = webcamRef.current?.video;
    if (!video || video.readyState !== 4) return; // caméra pas encore prête

    const canvas = document.createElement("canvas");
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, canvas.width, canvas.height);

    if (code) {
      lastScan.current = Date.now();
      onScan(code.data); // transmet l'UUID décodé au parent
    }
  }, [onScan]);

  useEffect(() => {
    if (!actif) return;
    intervalRef.current = setInterval(capture, 500); // vérifier 2x/seconde
    return () => clearInterval(intervalRef.current);  // nettoyage obligatoire
  }, [actif, capture]);

  return (
    <Webcam
      ref={webcamRef}
      className="w-full rounded-lg"
      videoConstraints={{ facingMode: "environment" }} // caméra arrière sur mobile
    />
  );
};

export default QRScanner;
