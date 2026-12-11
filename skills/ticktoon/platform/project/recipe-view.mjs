/** `tt recipe show` 的创作视图；--dev 才暴露 recipe 维护契约。 */
export function recipeShowView(recipe, { dev = false } = {}) {
  const { drawSource: _drawSource, ...template } = recipe.template || {};
  const view = {
    id: recipe.id,
    mode: recipe.mode || null,
    name: recipe.name,
    keywords: recipe.keywords || [],
    when: recipe.when || [],
    notWhen: recipe.notWhen || [],
    params: recipe.mode === 'params' ? (template.params || {}) : null,
    captions: recipe.captions ?? null,
    audio: recipe.audio ?? null,
    pacing: recipe.pacing ?? null,
    recipeErrors: recipe.recipeErrors ?? [],
  };
  if (dev) {
    view.abi = recipe.abi || null;
    view.rules = recipe.rules ?? null;
    view.template = recipe.mode === 'params' ? template : null;
  }
  return view;
}
