/** Valores por defecto cuando el store no define colores en landingConfig. */
export const DEFAULT_LANDING_PRIMARY = "#0d9488";
export const DEFAULT_LANDING_SECONDARY = "#115e59";

export function resolveLandingCssVars(config: {
  primaryColor?: string;
  secondaryColor?: string;
}): Record<string, string> {
  return {
    "--primary": config.primaryColor?.trim() || DEFAULT_LANDING_PRIMARY,
    "--secondary": config.secondaryColor?.trim() || DEFAULT_LANDING_SECONDARY,
  };
}
