import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useQueryStates } from "nuqs";

import paymentQueryKeys from "./queryKeys";
import { paymentAPI } from "../../services/api";
import { PaymentListQueryParamsSchema } from "../../schemas/input/payment.schemas";

const usePaymentList = () => {
    const [queryParams, setQueryParams] = useQueryStates(PaymentListQueryParamsSchema);
    const [offset, setOffset] = useState(0);

    const {
        data: paymentPage,
        isPending,
        isFetching,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: paymentQueryKeys.list(queryParams),
        queryFn: () => paymentAPI.getList(queryParams),
        placeholderData: (previousData) => previousData,
    });

    const navigate = (page: { cursor: string | null; offset: number }) => {
        setOffset(page.offset);
        setQueryParams((prev) => ({ ...prev, cursor: page.cursor }));
    };

    const setOrderBy = (order_by: string) => {
        setOffset(0);
        setQueryParams((prev) => ({ ...prev, order_by, cursor: null }));
    };

    return {
        paymentList: paymentPage?.items ?? [],
        paymentPage,
        isPending,
        isFetching,
        isError,
        error,
        refetch,
        queryParams: { ...queryParams, offset },
        offset,
        navigate,
        setOrderBy,
    };
};

export default usePaymentList;
