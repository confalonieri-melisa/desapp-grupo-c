import { Info, Tag } from "lucide-react";
import styles from "./PlayerTradingSection.module.scss";
import { useId } from "react";
import type { useP2POffers } from "../../hooks/useP2POffers";
import { validatePublish } from "../../utils/p2p-trading";
import { formatP2PCredits as formatCredits } from "../../utils/p2p-trading";
export default function P2PPublishForm({
  p2p,
  availableQuantity,
  totalQuantity,
  reservedQuantity,
}: {
  p2p: ReturnType<typeof useP2POffers>;
  availableQuantity: number | null;
  totalQuantity?: number | null;
  reservedQuantity?: number | null;
}) {
  const id = useId();
  const d = p2p.draft;
  const v = validatePublish(d.quantity, d.price, availableQuantity);
  return (
    <form
      className={styles.publishPanel}
      onSubmit={(e) => {
        e.preventDefault();
        p2p.openPublish(availableQuantity);
      }}
    >
      <h3 className={styles.iconHeading}>
        <Tag size={20} aria-hidden="true" /> Publicar oferta
      </h3>
      <div className={styles.availabilitySummary} aria-label="Disponibilidad de tokens">
        <p>
          <span>Tenencia total</span>
          <strong>{totalQuantity ?? "No confirmada"}</strong>
        </p>
        <p>
          <span>Reservados en ofertas</span>
          <strong>{reservedQuantity ?? "No confirmada"}</strong>
        </p>
        <p>
          <span>Disponibles para publicar</span>
          <strong>{availableQuantity ?? "No confirmada"}</strong>
        </p>
      </div>
      <label htmlFor={id + "q"}>Cantidad completa</label>
      <input
        id={id + "q"}
        inputMode="numeric"
        value={d.quantity}
        onChange={(e) => p2p.setDraft(e.target.value, d.price)}
        aria-describedby={id + "qe"}
        aria-invalid={!!d.quantity && !!v.quantityError}
      />
      <p id={id + "qe"}>{d.quantity && v.quantityError}</p>
      <label htmlFor={id + "p"}>Precio fijo por token</label>
      <input
        id={id + "p"}
        inputMode="decimal"
        value={d.price}
        onChange={(e) => p2p.setDraft(d.quantity, e.target.value)}
        aria-describedby={id + "pe"}
        aria-invalid={!!d.price && !!v.priceError}
      />
      <p id={id + "pe"}>{d.price && v.priceError}</p>
      {!v.error && <p>Total {formatCredits(v.total)}</p>}
      <p className={styles.infoBox}>
        <Info size={18} aria-hidden="true" />
        <span>
          Los tokens publicados quedan reservados hasta que la oferta se cancele o se complete.
        </span>
      </p>
      <button type="submit" disabled={!!v.error || p2p.result.status === "submitting"}>
        Revisar publicación
      </button>
    </form>
  );
}
