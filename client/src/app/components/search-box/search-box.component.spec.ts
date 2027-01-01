import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { element, type } from '../../testing';
import { SearchBoxComponent } from './search-box.component';

describe('SearchBoxComponent', () => {
  it('waits for a pause in the typing, but not after Enter', fakeAsync(() => {
    const fixture = TestBed.createComponent(SearchBoxComponent);
    fixture.componentRef.setInput('label', 'Search');
    fixture.detectChanges();
    const searched: string[] = [];
    fixture.componentInstance.searched.subscribe(value => searched.push(value));

    type(fixture, 'input', 'a');
    tick(100);
    type(fixture, 'input', 'ab');
    expect(searched).toEqual([]);
    tick(300);
    expect(searched).toEqual(['ab']);

    type(fixture, 'input', 'abc');
    element(fixture, 'form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(searched).toEqual(['ab', 'abc']);
    tick(300);
    expect(searched).toEqual(['ab', 'abc']);
  }));

  it('searches for nothing right away when it is cleared', fakeAsync(() => {
    const fixture = TestBed.createComponent(SearchBoxComponent);
    fixture.componentRef.setInput('label', 'Search');
    fixture.detectChanges();
    const searched: string[] = [];
    fixture.componentInstance.searched.subscribe(value => searched.push(value));
    type(fixture, 'input', 'a');
    tick(300);

    fixture.componentInstance.clear();
    expect(element<HTMLInputElement>(fixture, 'input').value).toBe('');
    expect(searched).toEqual(['a', '']);
    tick(300);
    expect(searched).toEqual(['a', '']);
  }));
});
