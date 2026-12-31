import { FormControl, FormGroup } from '@angular/forms';
import { httpUrl, mustMatch, notBlank, strongPassword } from './validators';

describe('validators', () => {
  const control = (value: string) => new FormControl(value, { nonNullable: true });

  it('strongPassword mirrors the rule of the server', () => {
    expect(strongPassword(control('Abcdefg1'))).toBeNull();
    for (const weak of ['Abcdef1', 'abcdefg1', 'ABCDEFG1', 'Abcdefgh']) {
      expect(strongPassword(control(weak))).withContext(weak).toEqual({ weakPassword: true });
    }
  });

  it('mustMatch compares the two controls', () => {
    const form = new FormGroup({ a: control('x'), b: control('y') }, { validators: mustMatch('a', 'b') });
    expect(form.errors).toEqual({ mustMatch: true });
    form.controls.b.setValue('x');
    expect(form.errors).toBeNull();
  });

  it('notBlank rejects spaces', () => {
    expect(notBlank(control('   '))).toEqual({ required: true });
    expect(notBlank(control(' a '))).toBeNull();
  });

  it('httpUrl only accepts http and https', () => {
    for (const url of ['https://example.com/a?b=c', 'http://localhost:4200', ' https://example.com ']) {
      expect(httpUrl(control(url))).withContext(url).toBeNull();
    }
    for (const url of ['example.com', 'ftp://example.com', 'javascript:alert(1)', 'https://', 'https:example.com', 'https://a b.com']) {
      expect(httpUrl(control(url))).withContext(url).toEqual({ url: true });
    }
  });
});
