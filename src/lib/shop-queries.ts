import { queryOptions } from "@tanstack/react-query";

import { getShopIdentity } from "./booking.functions";

/** Dados públicos da barbearia do endereço atual; mesma consulta na página, no login e no painel. */
export const shopIdentityQuery = queryOptions({
  queryKey: ["shop-identity"],
  queryFn: () => getShopIdentity(),
});
