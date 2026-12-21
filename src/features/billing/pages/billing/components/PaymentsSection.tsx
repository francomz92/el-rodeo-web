import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader } from "@components/ui/card";
import { CursorPagination, SelectInput } from "@components/index";
import { formatDateTime } from "@shared/utils/dates.utils";

import { usePaymentList } from "@billing/hooks/payment";
import { splitPaymentMethod } from "@billing/utils/payment.utils";

const ORDER_OPTIONS: Record<string, string> = {
    ID: "id",
    "Fecha de creación": "created_at",
    "Última actualización": "updated_at",
    Nombre: "name",
};

const PaymentsSection: React.FC = () => {
    const {
        paymentList,
        paymentPage,
        isPending,
        isFetching,
        isError,
        queryParams,
        offset,
        navigate,
        setOrderBy,
        refetch,
    } = usePaymentList();

    const filterSignature = JSON.stringify([queryParams.limit, queryParams.order_by]);

    return (
        <Card className="p-0">
            <CardHeader className="gap-2 px-6 pt-4 pb-4 border-b border-border">
                <h2 className="text-base font-medium text-card-foreground">Historial de pagos</h2>
            </CardHeader>
            <CardContent className="p-6">
                <div className="mb-6 grid gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-foreground">Ordenar por</label>
                        <SelectInput
                            value={queryParams.order_by}
                            onValueChange={setOrderBy}
                            options={ORDER_OPTIONS}
                        />
                    </div>
                </div>

                <div className="mb-6 overflow-hidden rounded-xl border border-border bg-background">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border bg-muted/60 text-center">
                                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Estado
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Monto
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Descripción
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Método de pago
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Pagado el
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Creado el
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {isPending && (
                                    <>
                                        {[0, 1, 2].map((row) => (
                                            <tr key={`payment-skeleton-${row}`} className="border-b border-border last:border-0">
                                                <td colSpan={6} className="px-4 py-3">
                                                    {row === 0 && <span className="sr-only">Cargando...</span>}
                                                    <div aria-hidden="true" className="h-5 animate-pulse rounded-md bg-muted" />
                                                </td>
                                            </tr>
                                        ))}
                                    </>
                                )}

                                {!isPending && !isError && paymentList.map((payment) => {
                                    const { brand, type } = splitPaymentMethod(payment.payment_method);
                                    return (
                                        <tr key={payment.id} className="border-b border-border text-center last:border-0">
                                            <td className="px-4 py-3">{payment.status}</td>
                                            <td className="px-4 py-3">
                                                {payment.amount} {payment.currency}
                                            </td>
                                            <td className="px-4 py-3">{payment.description ?? "—"}</td>
                                            <td className="px-4 py-3">
                                                {brand || type ? (
                                                    <span>
                                                        {brand ?? "—"}
                                                        {type ? ` / ${type}` : ""}
                                                    </span>
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {payment.paid_at ? formatDateTime(payment.paid_at) : "—"}
                                            </td>
                                            <td className="px-4 py-3">
                                                {formatDateTime(payment.created_at)}
                                            </td>
                                        </tr>
                                    );
                                })}

                                {!isPending && isError && (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-10 text-center">
                                            <p className="font-medium text-destructive">
                                                No se pudieron cargar los pagos.
                                            </p>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="mt-3"
                                                onClick={() => {
                                                    void refetch();
                                                }}
                                            >
                                                Reintentar
                                            </Button>
                                        </td>
                                    </tr>
                                )}

                                {!isPending && !isError && paymentList.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                                            0 pagos — No se encontraron pagos.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <CursorPagination
                    filterSignature={filterSignature}
                    cursor={queryParams.cursor}
                    offset={offset}
                    count={paymentList.length}
                    total={paymentPage?.total ?? 0}
                    nextCursor={paymentPage?.next_cursor ?? null}
                    isFetching={isFetching}
                    onNavigate={navigate}
                />
            </CardContent>
        </Card>
    );
};

export default PaymentsSection;
