import { Injectable } from '@angular/core';
import { filter, Observable, Subject } from 'rxjs';
import { Alert, AlertOptions, AlertType } from '../models/alert';

/** Alerts close by themselves unless `autoClose: false` is passed. */
@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly subject = new Subject<Alert>();
  private readonly defaultId = 'default-alert';

  onAlert(id = this.defaultId): Observable<Alert> {
    return this.subject.pipe(filter(alert => alert.id === id));
  }

  success(message: string, options?: AlertOptions) {
    this.alert(AlertType.Success, message, options);
  }

  error(message: string, options?: AlertOptions) {
    this.alert(AlertType.Error, message, options);
  }

  info(message: string, options?: AlertOptions) {
    this.alert(AlertType.Info, message, options);
  }

  warn(message: string, options?: AlertOptions) {
    this.alert(AlertType.Warning, message, options);
  }

  /** An alert without a message tells the component to clear its list. */
  clear(id = this.defaultId) {
    this.subject.next({ id });
  }

  private alert(type: AlertType, message: string, options?: AlertOptions) {
    this.subject.next({ id: this.defaultId, autoClose: true, ...options, type, message });
  }
}
