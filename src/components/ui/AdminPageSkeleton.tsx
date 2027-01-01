import "./AdminPageSkeleton.css";

export function AdminPageSkeleton({
  variant = "list",
}: {
  variant?: "list" | "editor";
}) {
  return (
    <div
      className="ui-admin-skeleton"
      data-variant={variant}
      aria-hidden="true"
    >
      <div className="ui-admin-skeleton__bar ui-admin-skeleton__title" />
      {variant === "editor" ? (
        <div className="ui-admin-skeleton__workspace">
          <div className="ui-admin-skeleton__editor">
            <div className="ui-admin-skeleton__bar" />
            <div className="ui-admin-skeleton__canvas" />
          </div>
          <div className="ui-admin-skeleton__settings">
            <div className="ui-admin-skeleton__bar" />
            <div className="ui-admin-skeleton__control" />
            <div className="ui-admin-skeleton__control" />
            <div className="ui-admin-skeleton__control" />
          </div>
        </div>
      ) : (
        <>
          <div className="ui-admin-skeleton__filter">
            <div className="ui-admin-skeleton__control" />
            <div className="ui-admin-skeleton__control" />
            <div className="ui-admin-skeleton__control" />
          </div>
          <div className="ui-admin-skeleton__rows">
            {Array.from({ length: 5 }, (_, index) => (
              <div className="ui-admin-skeleton__row" key={index}>
                <div className="ui-admin-skeleton__bar" />
                <div className="ui-admin-skeleton__bar" />
                <div className="ui-admin-skeleton__bar" />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
