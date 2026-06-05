import { Check, X } from "../icons";

const rules = [
  { key: "length", label: "Au moins 8 caractères", test: (v) => v.length >= 8 },
  { key: "uppercase", label: "Une lettre majuscule", test: (v) => /[A-Z]/.test(v) },
  { key: "digit", label: "Un chiffre", test: (v) => /[0-9]/.test(v) },
];

export function PasswordChecklist({ value, confirmation, showMatch }) {
  const allRulesPass = rules.every((r) => r.test(value));
  const matchPass = value.length > 0 && value === confirmation;

  return (
    <div className="mt-2 p-3 bg-[#1F2937] border border-[#374151] rounded-lg space-y-1.5">
      {rules.map((rule) => {
        const pass = rule.test(value);
        return (
          <div key={rule.key} className="flex items-center gap-2 text-sm">
            {pass ? (
              <Check className="w-4 h-4 text-[#10B981] shrink-0" />
            ) : (
              <X className="w-4 h-4 text-[#9CA3AF] shrink-0" />
            )}
            <span className={pass ? "text-[#10B981]" : "text-[#9CA3AF]"}>{rule.label}</span>
          </div>
        );
      })}
      {showMatch && (
        <div className="flex items-center gap-2 text-sm">
          {matchPass ? (
            <Check className="w-4 h-4 text-[#10B981] shrink-0" />
          ) : (
            <X className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          )}
          <span className={matchPass ? "text-[#10B981]" : "text-[#9CA3AF]"}>
            Les mots de passe correspondent
          </span>
        </div>
      )}
      {allRulesPass && matchPass && showMatch && (
        <p className="text-xs text-[#10B981] pt-1 border-t border-[#374151] mt-1.5">
          Mot de passe valide
        </p>
      )}
    </div>
  );
}
