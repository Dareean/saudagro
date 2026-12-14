import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { demoClient } from './demo';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const allowDemoFlag = (import.meta.env.VITE_ALLOW_DEMO as string | undefined) === '1';

export const HAS_SUPABASE = Boolean(supabaseUrl && supabaseAnonKey);

// Mode demo lokal hanya bila Supabase belum terhubung DAN (dev atau flag eksplisit).
// Di produksi tanpa flag, demo ditolak supaya akun contoh tidak terbuka ke publik.
export const IS_DEMO = !HAS_SUPABASE && (import.meta.env.DEV || allowDemoFlag);
export const DEMO_REFUSED = !HAS_SUPABASE && !IS_DEMO;

const refusedMessage =
  'Sistem mitra Saudagro belum terhubung ke server. Pendaftaran dan masuk sementara lewat WhatsApp admin.';

const refusedClient = {
  from() {
    const empty = Promise.resolve({ data: [], error: { message: refusedMessage } });
    const chain: Record<string, unknown> = {};
    const self = () => chain;
    chain.select = self;
    chain.insert = () => Promise.resolve({ data: null, error: { message: refusedMessage } });
    chain.update = self;
    chain.delete = self;
    chain.eq = self;
    chain.neq = self;
    chain.in = self;
    chain.or = self;
    chain.order = self;
    chain.limit = self;
    chain.single = () => Promise.resolve({ data: null, error: { message: refusedMessage } });
    chain.maybeSingle = () => Promise.resolve({ data: null, error: null });
    chain.then = empty.then.bind(empty);
    return chain;
  },
  async rpc() {
    return { data: null, error: { message: refusedMessage } };
  },
  auth: {
    async getSession() {
      return { data: { session: null } };
    },
    onAuthStateChange() {
      return { data: { subscription: { unsubscribe: () => undefined } } };
    },
    async signInWithOtp() {
      return { error: { message: refusedMessage } };
    },
    async verifyOtp() {
      return { data: { user: null }, error: { message: refusedMessage } };
    },
    async signOut() {
      return { error: null };
    },
  },
};

export const supabase: SupabaseClient = HAS_SUPABASE
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : ((IS_DEMO ? demoClient : refusedClient) as unknown as SupabaseClient);
