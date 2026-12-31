import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AlertService } from '../../services/alert.service';
import { element, provideTesting, text } from '../../testing';
import { AlertComponent } from './alert.component';

describe('AlertComponent', () => {
  let fixture: ComponentFixture<AlertComponent>;
  let alerts: AlertService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AlertComponent],
      providers: provideTesting([{ path: '**', children: [] }])
    });
    fixture = TestBed.createComponent(AlertComponent);
    alerts = TestBed.inject(AlertService);
    fixture.detectChanges();
  });

  it('shows messages as text, not html', fakeAsync(() => {
    alerts.error('<b>bold</b>');
    fixture.detectChanges();
    expect(text(fixture)).toContain('<b>bold</b>');
    expect(element(fixture, '.alert-error').querySelector('b')).toBeNull();
    tick(6000);
  }));

  it('closes each alert by itself', fakeAsync(() => {
    alerts.success('first');
    tick(3000);
    alerts.info('second');
    alerts.warn('sticky', { autoClose: false });
    tick(2500);
    expect(fixture.componentInstance.alerts.map(a => a.message)).toEqual(['second', 'sticky']);
    tick(3000);
    expect(fixture.componentInstance.alerts.map(a => a.message)).toEqual(['sticky']);
  }));

  it('does not repeat a message that is already shown', fakeAsync(() => {
    alerts.error('Offline');
    alerts.error('Offline');
    expect(fixture.componentInstance.alerts.length).toBe(1);
    tick(6000);
    alerts.error('Offline');
    expect(fixture.componentInstance.alerts.length).toBe(1);
    tick(6000);
  }));

  it('keeps flagged alerts for one navigation', async () => {
    const router = TestBed.inject(Router);
    alerts.success('kept', { keepAfterRouteChange: true, autoClose: false });
    alerts.success('dropped', { autoClose: false });
    await router.navigateByUrl('/a');
    expect(fixture.componentInstance.alerts.map(a => a.message)).toEqual(['kept']);
    await router.navigateByUrl('/b');
    expect(fixture.componentInstance.alerts).toEqual([]);
  });
});
