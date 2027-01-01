import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Same rules as the server. The labels are listed next to the field before anything is typed. */
export const PASSWORD_RULES: readonly { label: string; pattern: RegExp }[] = [
  { label: '8 characters or more', pattern: /^.{8,}$/s },
  { label: 'A lowercase letter', pattern: /[a-z]/ },
  { label: 'An uppercase letter', pattern: /[A-Z]/ },
  { label: 'A digit', pattern: /\d/ }
];

export function strongPassword(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value;
  return !value || PASSWORD_RULES.every(rule => rule.pattern.test(value)) ? null : { weakPassword: true };
}

/** Group validator: sets `mustMatch` on the group when the two controls differ. */
export function mustMatch(name: string, confirmName: string): ValidatorFn {
  return group =>
    group.get(name)?.value === group.get(confirmName)?.value ? null : { mustMatch: true };
}

/** Like Validators.required, but text made of spaces only is empty too. */
export function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value?.trim() ? null : { required: true };
}

export function httpUrl(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value?.trim();
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !/[\s%]/.test(url.hostname) ? null : { url: true };
  } catch {
    return { url: true };
  }
}
