import { Check, Circle, X } from "lucide-react";
import { PASSWORD_RULES } from "@/utils/passwordPolicy";

interface PasswordRulesProps {
  id?: string;
  password: string;
  /** Highlight unmet rules in red, e.g. after a rejected submission. */
  showErrors?: boolean;
}

export const PasswordRules = ({ id, password, showErrors = false }: PasswordRulesProps) => (
  <div id={id} className="space-y-1 text-xs" data-testid="password-rules">
    <p className="text-muted-foreground">Your password must have:</p>
    <ul className="space-y-1">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        const failed = !met && showErrors;
        const Icon = met ? Check : failed ? X : Circle;
        return (
          <li
            key={rule.id}
            data-met={met}
            className={`flex items-center gap-2 ${met ? "text-green-700" : failed ? "text-destructive font-medium" : "text-muted-foreground"}`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{rule.label}</span>
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        );
      })}
    </ul>
    <p className="text-muted-foreground" data-testid="password-common-note">
      Well-known passwords such as Test@123 or Pakistan@1 are not accepted, even if they follow these rules.
    </p>
  </div>
);
