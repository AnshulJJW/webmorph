/**
 * The only button in the app.
 *
 * `variant` picks the look, `size` picks the padding, and everything else
 * (onClick, disabled, aria-label, title) is forwarded straight to the real
 * <button> with the `...rest` spread. That is why no other file ever needs to
 * remember what a WebMorph button looks like.
 */
/**
 * Tailwind only emits a class it can SEE in the source, so the variant classes
 * are spelled out here rather than built with string concatenation.
 */
const VARIANT_CLASS = {
  primary: 'btn--primary',
  secondary: 'btn--secondary',
  ghost: 'btn--ghost',
  danger: 'btn--danger',
};

export default function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  const classes = [
    'btn',
    VARIANT_CLASS[variant] || VARIANT_CLASS.secondary,
    size === 'sm' ? 'btn--sm' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
