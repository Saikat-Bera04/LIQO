import { ORDER_TRACKING_TTL_MS } from '../../config/constants.js';
import type { ExecuteResult, OrderSummary } from '../../types/execution.types.js';
import { AppError } from '../../utils/errors.js';
import { jupiterService, type JupiterService } from '../jupiter/jupiter.service.js';

type OrderState = 'issued' | 'executing' | 'executed' | 'unknown';

/** What we remember about an issued order. Never the transaction itself. */
export interface TrackedOrder {
  requestId: string;
  taker: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  minOutAmount: string;
  issuedAt: number;
  state: OrderState;
  result?: ExecuteResult;
}

/**
 * Separates the three steps: quote (no tx) → order (unsigned tx for the user's
 * wallet) → execute (relay of a tx the user already signed in Phantom).
 * The backend never signs and never initiates execution on its own.
 */
export class ExecutionService {
  private readonly orders = new Map<string, TrackedOrder>();

  constructor(private readonly jupiter: JupiterService = jupiterService) {}

  async createOrder(p: { inputMint: string; outputMint: string; amount: string; slippageBps?: number; taker: string }): Promise<OrderSummary> {
    const order = await this.jupiter.order(p);
    this.prune();
    this.orders.set(order.requestId, {
      requestId: order.requestId,
      taker: order.taker,
      inputMint: order.inputMint,
      outputMint: order.outputMint,
      inAmount: order.inAmount,
      outAmount: order.outAmount,
      minOutAmount: order.minOutAmount,
      issuedAt: Date.now(),
      state: 'issued',
    });
    return order;
  }

  getOrder(requestId: string): TrackedOrder | undefined {
    this.prune();
    return this.orders.get(requestId);
  }

  /** Relays a user-signed transaction to Jupiter exactly once per requestId. */
  async execute(signedTransaction: string, requestId: string): Promise<ExecuteResult> {
    const order = this.getOrder(requestId);
    if (!order) throw new AppError(404, 'Unknown or expired requestId — request a new order', 'ORDER_UNKNOWN');
    if (order.state === 'executing') throw new AppError(409, 'This order is already being submitted', 'DUPLICATE_SUBMISSION');
    if (order.state === 'executed') {
      throw new AppError(409, 'This order was already submitted', 'DUPLICATE_SUBMISSION', { previous: order.result });
    }
    if (order.state === 'unknown') {
      throw new AppError(409, 'Previous submission outcome is unknown; check POST /api/trade/receipt before retrying', 'SUBMISSION_OUTCOME_UNKNOWN');
    }

    order.state = 'executing';
    try {
      const res = await this.jupiter.execute(signedTransaction, requestId);
      order.result = {
        requestId,
        status: res.status,
        signature: res.signature ?? null,
        code: res.code ?? null,
        error: res.error ?? null,
        slot: res.slot != null ? String(res.slot) : null,
        note: 'Reported by Jupiter. Verify on-chain via POST /api/trade/receipt before treating as settled.',
      };
      order.state = 'executed';
      return order.result;
    } catch (err) {
      // A definitive rejection (4xx / rate limit) means nothing was submitted — allow a retry.
      // Timeouts / 5xx may have landed — block resubmission until a receipt check.
      const definitive = err instanceof AppError && (err.statusCode === 422 || err.statusCode === 429);
      order.state = definitive ? 'issued' : 'unknown';
      throw err;
    }
  }

  private prune(): void {
    const cutoff = Date.now() - ORDER_TRACKING_TTL_MS;
    for (const [id, o] of this.orders) if (o.issuedAt < cutoff) this.orders.delete(id);
  }
}

export const executionService = new ExecutionService();
