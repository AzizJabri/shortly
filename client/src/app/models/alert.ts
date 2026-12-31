export enum AlertType {
  Success,
  Error,
  Info,
  Warning
}

export interface AlertOptions {
  id?: string;
  autoClose?: boolean;
  keepAfterRouteChange?: boolean;
}

export interface Alert extends AlertOptions {
  type?: AlertType;
  message?: string;
  fade?: boolean;
}
