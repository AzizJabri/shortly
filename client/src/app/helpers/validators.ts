import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Same rule as the server: 8+ characters with a lowercase letter, an uppercase letter and a digit. */
export function strongPassword(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value;
  if (!value) {
    return null;
  }
  const strong = value.length >= 8 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);
  return strong ? null : { weakPassword: true };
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
