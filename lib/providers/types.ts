export interface ProviderResult<T> {
  data: T;
  provider: string;
  costEstimate: number;
}

export type ProviderFn<TInput, TOutput> = (input: TInput) => Promise<ProviderResult<TOutput>>;

export interface ProviderChainEntry<TInput, TOutput> {
  name: string;
  kind: 'managed' | 'gpu' | 'local';
  run: ProviderFn<TInput, TOutput>;
}
