/** Resorte: da peso al movimiento. Arranca, se pasa apenas un poco y se asienta. */
export class Spring {
  private velocity = 0;
  private started = false;

  constructor(
    /** Más alto = responde más rápido. */
    private readonly stiffness: number,
    /** 1 = sin rebote. */
    private readonly damping = 1,
    public value = 0,
    /** false: arranca en `value` y se mueve hasta el destino, en vez de aparecer ya en él. */
    snap = true,
  ) {
    this.started = !snap;
  }

  step(target: number, delta: number): number {
    // El primer cuadro arranca en su sitio: quien recarga a mitad de página no ve un salto.
    if (!this.started) {
      this.started = true;
      this.value = target;
      return target;
    }
    const friction = 2 * Math.sqrt(this.stiffness) * this.damping;
    const steps = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity += (this.stiffness * (target - this.value) - friction * this.velocity) * dt;
      this.value += this.velocity * dt;
    }
    return this.value;
  }
}

/** Curva suave entre 0 y 1, con arranque y llegada lentos. */
export const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
