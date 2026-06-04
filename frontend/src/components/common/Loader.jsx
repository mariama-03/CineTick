// Spinner de chargement (plein écran ou inline)
const Loader = ({ fullscreen = false, message = "Chargement..." }) => {
  const classes = fullscreen
    ? "fixed inset-0 flex items-center justify-center bg-[#0D0D0D] z-50"
    : "flex items-center justify-center py-12";

  return (
    <div className={classes}>
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-[#F5A623]/30 border-t-[#F5A623] rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#9CA3AF] text-sm">{message}</p>
      </div>
    </div>
  );
};

export default Loader;
