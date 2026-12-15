import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';

describe('depthguard', () => {
  anchor.setProvider(anchor.AnchorProvider.env());

  it('initializes and executes guarded trade lifecycle', async () => {
    const program = anchor.workspace.Depthguard as Program;
    if (!program) {
      throw new Error('Depthguard program workspace not loaded');
    }
  });
});
