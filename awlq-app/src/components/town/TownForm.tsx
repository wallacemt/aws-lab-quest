"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { EyeClosed, EyeIcon } from "lucide-react";
import "./town.css";

type FieldProps = Omit<ComponentProps<"input">, "onChange" | "className"> & {
  label: string;
  onValueChange: (value: string) => void;
};

export function TownField({
  label,
  hint,
  action,
  onValueChange,
  ...input
}: FieldProps & { hint?: string; action?: ReactNode }) {
  return (
    <div>
      <label className="town-label" htmlFor={input.id}>
        {label}
      </label>
      <div className="town-field">
        <input
          {...input}
          className="town-input"
          aria-describedby={hint ? `${input.id}-hint` : undefined}
          onChange={(event) => onValueChange(event.target.value)}
        />
        {action}
      </div>
      {hint && (
        <p className="town-hint" id={`${input.id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function TownPasswordField({
  label,
  toggleLabel = "senha",
  onValueChange,
  ...input
}: FieldProps & { toggleLabel?: string }) {
  const [visible, setVisible] = useState(false);
  const action = `${visible ? "Ocultar" : "Mostrar"} ${toggleLabel}`;

  return (
    <div>
      <label className="town-label" htmlFor={input.id}>
        {label}
      </label>
      <div className="town-field">
        <input
          {...input}
          type={visible ? "text" : "password"}
          className="town-input"
          data-with-toggle=""
          onChange={(event) => onValueChange(event.target.value)}
        />
        <button
          type="button"
          className="town-field-toggle"
          onClick={() => setVisible((value) => !value)}
          aria-label={action}
          title={action}
        >
          {visible ? <EyeClosed size={20} /> : <EyeIcon size={20} />}
        </button>
      </div>
    </div>
  );
}

export function TownCheck({
  checked,
  onCheckedChange,
  children,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="town-check">
      <input
        type="checkbox"
        required
        checked={checked}
        onChange={(event) => onCheckedChange(event.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

export function TownNotice({
  tone,
  children,
}: {
  tone: "error" | "success" | "warning";
  children: ReactNode;
}) {
  return (
    <p className="town-notice" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
