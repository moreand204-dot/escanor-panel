export class PanelError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
