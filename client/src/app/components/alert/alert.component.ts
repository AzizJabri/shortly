import { Component, inject, Input, OnInit, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';
import { Alert, AlertType } from '../../models/alert';
import { AlertService } from '../../services/alert.service';

const AUTO_CLOSE_MS = 5000;
const FADE_MS = 250;

@Component({
  selector: 'app-alert',
  standalone: true,
  templateUrl: './alert.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './alert.component.scss'
})
export class AlertComponent implements OnInit {
  @Input() id = 'default-alert';

  alerts: Alert[] = [];

  private readonly destroyRef = inject(DestroyRef);

  constructor(private router: Router, private alertService: AlertService) {}

  ngOnInit(): void {
    this.alertService
      .onAlert(this.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(alert => (alert.message ? this.add(alert) : this.clear()));

    this.router.events
      .pipe(filter(event => event instanceof NavigationStart), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.clear());
  }

  removeAlert(alert: Alert): void {
    alert.fade = true;
    setTimeout(() => (this.alerts = this.alerts.filter(x => x !== alert)), FADE_MS);
  }

  cssClass(alert: Alert): string {
    const typeClass = {
      [AlertType.Success]: 'alert-success',
      [AlertType.Error]: 'alert-error',
      [AlertType.Info]: 'alert-info',
      [AlertType.Warning]: 'alert-warning'
    }[alert.type ?? AlertType.Info];
    return `alert z-50 transition-opacity ${typeClass} ${alert.fade ? 'opacity-0' : ''}`;
  }

  private add(alert: Alert): void {
    // Several requests failing for the same reason only need one message.
    const shown = this.alerts.find(x => !x.fade && x.type === alert.type && x.message === alert.message);
    if (shown) {
      shown.keepAfterRouteChange ||= alert.keepAfterRouteChange;
      return;
    }
    this.alerts.push(alert);
    if (alert.autoClose) {
      setTimeout(() => this.removeAlert(alert), AUTO_CLOSE_MS);
    }
  }

  /** Alerts flagged with keepAfterRouteChange survive one navigation. */
  private clear(): void {
    this.alerts = this.alerts.filter(alert => alert.keepAfterRouteChange);
    this.alerts.forEach(alert => (alert.keepAfterRouteChange = false));
  }
}
