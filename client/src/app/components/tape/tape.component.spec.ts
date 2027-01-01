import { TestBed } from '@angular/core/testing';
import { element } from '../../testing';
import { TapeComponent } from './tape.component';

describe('TapeComponent', () => {
  function render(length: number, from?: number) {
    const fixture = TestBed.createComponent(TapeComponent);
    fixture.componentRef.setInput('length', length);
    fixture.componentRef.setInput('from', from);
    fixture.detectChanges();
    return { read: element(fixture, '.readout').innerText.trim(), tape: fixture.componentInstance };
  }

  it('reads the length', () => {
    expect(render(207).read).toBe('207 characters');
    expect(render(1).read).toBe('1 character');
  });

  it('keeps the scale of the long link when it gets shorter', () => {
    const { read, tape } = render(19, 207);
    expect(read).toBe('19 characters, down from 207');
    expect(tape.scale().max).toBe(500);
  });

  it('claims no saving when there is none', () => {
    const { read, tape } = render(26, 20);
    expect(read).toBe('26 characters');
    expect(tape.scale().max).toBe(50);
  });
});
