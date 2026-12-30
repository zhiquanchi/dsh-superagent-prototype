/** Model catalog for role model pickers, built from DSH's LLM registry (`ctx.llm`). */
import type { Context } from '@deepseek-ai/cordis'
import type { SessionId } from '@deepseek-ai/dsh-session'

export interface ModelCatalogModel { id: string; name: string; reasoning?: { efforts: readonly { id: string; name: string }[] } }
export interface ModelCatalogGroup { id: string; name: string; models: ModelCatalogModel[] }
export interface ModelCatalogDefault { provider: string; model: string; reasoningEffort?: string }
export interface ModelCatalog {
  groups: ModelCatalogGroup[]
  default?: ModelCatalogDefault
  failures: { provider: string; error: string }[]
}

/** List advertised providers and their models, recording per-provider read failures without failing the whole list. */
export async function loadModelCatalog(ctx: Context, masterId?: string): Promise<ModelCatalog> {
  const config = masterId ? ctx.agents.get(masterId as SessionId)?.session.requestHeader()?.config : undefined
  const defaultSelection: ModelCatalogDefault | undefined = config ? { provider: config.provider, model: config.model, ...config.reasoningEffort ? { reasoningEffort: config.reasoningEffort } : {} } : undefined
  const groups: ModelCatalogGroup[] = []
  const failures: { provider: string; error: string }[] = []
  for (const provider of ctx.llm.listProviders()) {
    try {
      const models = await ctx.llm.listModels(provider.id)
      groups.push({ id: provider.id, name: provider.name, models: models.map(model => ({ id: model.id, name: model.name })) })
    } catch (error) {
      groups.push({ id: provider.id, name: provider.name, models: [] })
      failures.push({ provider: provider.id, error: String(error) })
    }
  }
  return { groups, ...(defaultSelection ? { default: defaultSelection } : {}), failures }
}
