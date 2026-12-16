import { api } from "../apiSlice";

const tripsApiConfig = api.enhanceEndpoints({
  addTagTypes: ["Trips", "TripRequests", "NoShows", "PassengerRefunds"],
});

const tripsApi = tripsApiConfig.injectEndpoints({
  endpoints: (builder) => ({
    getAllTrips: builder.query({
      query: ({ status, page }: any) => ({
        url: `/v1/admin/trips`,
        method: "GET",
        params: { status, page },
      }),
      providesTags: ["Trips"],
    }),

    getTripRequest: builder.query({
      query: ({ status, page = 1, limit = 20 }: any = {}) => ({
        url: `/v1/trip-requests`,
        method: "GET",
        params: { status, page, limit },
      }),
      providesTags: ["TripRequests"],
    }),

    getSingleTrip: builder.query({
      query: ({ trip }: any) => ({
        url: `/v1/admin/trips/${trip}`,
        method: "GET",
      }),
      providesTags: ["Trips"],
    }),

    getSingleTripRequest: builder.query({
      query: (tripid: string) => ({
        url: `/v1/trip-requests/${tripid}`,
        method: "GET",
      }),
      providesTags: (result, error, tripid) => [
        { type: "TripRequests", id: tripid },
      ],
    }),

    approveTripRequest: builder.mutation({
      query: (
        arg: string | { tripid: string; tripId?: string; adminNote?: string }
      ) => {
        const { tripid, ...body } =
          typeof arg === "string" ? { tripid: arg } : arg;
        return {
          url: `/v1/trip-requests/${tripid}/approve`,
          method: "PATCH",
          body,
        };
      },
      invalidatesTags: (result, error, arg) => {
        const tripid = typeof arg === "string" ? arg : arg.tripid;
        return ["TripRequests", { type: "TripRequests", id: tripid }];
      },
    }),

    declineTripRequest: builder.mutation({
      query: ({
        tripid,
        reason,
        adminNote,
      }: {
        tripid: string;
        reason?: string;
        adminNote?: string;
      }) => ({
        url: `/v1/trip-requests/${tripid}/decline`,
        method: "PATCH",
        body: { reason: reason ?? adminNote ?? "" },
      }),
      invalidatesTags: (result, error, { tripid }) => [
        "TripRequests",
        { type: "TripRequests", id: tripid },
      ],
    }),

    // ============================================================
    // ADMIN — Driver Refunds (driver reports passenger)
    // /v1/admin/no-shows
    // ============================================================

    getAllNoShows: builder.query({
      query: ({ status, page = 1, limit = 20 }: any = {}) => ({
        url: `/v1/admin/no-shows`,
        method: "GET",
        params: { status, page, limit },
      }),
      providesTags: ["NoShows"],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[getAllNoShows] 🚀 Request params:",
          JSON.stringify(arg, null, 2)
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[getAllNoShows] ✅ Full response:",
            JSON.stringify(data, null, 2)
          );
          console.log(
            "[getAllNoShows] 📦 List count:",
            data?.result?.data?.length ?? 0
          );
          console.log(
            "[getAllNoShows] 📄 Pagination meta:",
            JSON.stringify(data?.result?.meta, null, 2)
          );
          if (data?.result?.data?.length) {
            console.log(
              "[getAllNoShows] 🧾 First no-show item:",
              JSON.stringify(data.result.data[0], null, 2)
            );
          }
        } catch (err) {
          console.error("[getAllNoShows] ❌ Failed:", err);
        }
      },
    }),

    getSingleNoShow: builder.query({
      query: (id: string) => ({
        url: `/v1/admin/no-shows/${id}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [{ type: "NoShows", id }],
      async onQueryStarted(id, { queryFulfilled }) {
        console.log("[getSingleNoShow] 🚀 Requesting id:", id);
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[getSingleNoShow] ✅ Full response:",
            JSON.stringify(data, null, 2)
          );
        } catch (err) {
          console.error("[getSingleNoShow] ❌ Failed:", err);
        }
      },
    }),

    approveNoShow: builder.mutation({
      query: ({ id, adminNote }: { id: string; adminNote?: string }) => ({
        url: `/v1/admin/no-shows/${id}/approve`,
        method: "PATCH",
        body: adminNote ? { adminNote } : {},
      }),
      invalidatesTags: (result, error, { id }) => [
        "NoShows",
        { type: "NoShows", id },
      ],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[approveNoShow] 🚀 Request payload:",
          JSON.stringify(arg, null, 2)
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[approveNoShow] ✅ Response:",
            JSON.stringify(data, null, 2)
          );
        } catch (err) {
          console.error("[approveNoShow] ❌ Failed:", err);
        }
      },
    }),

    declineNoShow: builder.mutation({
      query: ({ id, reason }: { id: string; reason?: string }) => ({
        url: `/v1/admin/no-shows/${id}/decline`,
        method: "PATCH",
        body: { reason: reason ?? "" },
      }),
      invalidatesTags: (result, error, { id }) => [
        "NoShows",
        { type: "NoShows", id },
      ],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[declineNoShow] 🚀 Request payload:",
          JSON.stringify(arg, null, 2)
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[declineNoShow] ✅ Response:",
            JSON.stringify(data, null, 2)
          );
        } catch (err) {
          console.error("[declineNoShow] ❌ Failed:", err);
        }
      },
    }),

    // ============================================================
    // ADMIN — Passenger Refunds (passenger reports driver)
    // /v1/admin/driver-no-shows
    // ============================================================

    getAllPassengerRefunds: builder.query({
      query: ({ status, page = 1, limit = 20 }: any = {}) => ({
        url: `/v1/admin/driver-no-shows`,
        method: "GET",
        params: { status, page, limit },
      }),
      providesTags: ["PassengerRefunds"],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[getAllPassengerRefunds] 🚀 Request params:",
          JSON.stringify(arg, null, 2)
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[getAllPassengerRefunds] ✅ Full response:",
            JSON.stringify(data, null, 2)
          );
          console.log(
            "[getAllPassengerRefunds] 📦 List count:",
            data?.result?.data?.length ?? 0
          );
          console.log(
            "[getAllPassengerRefunds] 📄 Pagination meta:",
            JSON.stringify(data?.result?.meta, null, 2)
          );
          if (data?.result?.data?.length) {
            console.log(
              "[getAllPassengerRefunds] 🧾 First item:",
              JSON.stringify(data.result.data[0], null, 2)
            );
          }
        } catch (err) {
          console.error("[getAllPassengerRefunds] ❌ Failed:", err);
        }
      },
    }),

    getSinglePassengerRefund: builder.query({
      query: (id: string) => ({
        url: `/v1/admin/driver-no-shows/${id}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [
        { type: "PassengerRefunds", id },
      ],
      async onQueryStarted(id, { queryFulfilled }) {
        console.log("[getSinglePassengerRefund] 🚀 Requesting id:", id);
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[getSinglePassengerRefund] ✅ Full response:",
            JSON.stringify(data, null, 2)
          );
        } catch (err) {
          console.error("[getSinglePassengerRefund] ❌ Failed:", err);
        }
      },
    }),

    approvePassengerRefund: builder.mutation({
      query: ({ id, adminNote }: { id: string; adminNote?: string }) => ({
        url: `/v1/admin/driver-no-shows/${id}/approve`,
        method: "PATCH",
        body: adminNote ? { adminNote } : {},
      }),
      invalidatesTags: (result, error, { id }) => [
        "PassengerRefunds",
        { type: "PassengerRefunds", id },
      ],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[approvePassengerRefund] 🚀 Request payload:",
          JSON.stringify(arg, null, 2)
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[approvePassengerRefund] ✅ Response:",
            JSON.stringify(data, null, 2)
          );
        } catch (err) {
          console.error("[approvePassengerRefund] ❌ Failed:", err);
        }
      },
    }),

    declinePassengerRefund: builder.mutation({
      query: ({ id, reason }: { id: string; reason?: string }) => ({
        url: `/v1/admin/driver-no-shows/${id}/decline`,
        method: "PATCH",
        body: { reason: reason ?? "" },
      }),
      invalidatesTags: (result, error, { id }) => [
        "PassengerRefunds",
        { type: "PassengerRefunds", id },
      ],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[declinePassengerRefund] 🚀 Request payload:",
          JSON.stringify(arg, null, 2)
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[declinePassengerRefund] ✅ Response:",
            JSON.stringify(data, null, 2)
          );
        } catch (err) {
          console.error("[declinePassengerRefund] ❌ Failed:", err);
        }
      },
    }),
  }),
});

export const {
  useGetSingleTripQuery,
  useGetAllTripsQuery,
  useGetTripRequestQuery,
  useGetSingleTripRequestQuery,
  useApproveTripRequestMutation,
  useDeclineTripRequestMutation,
  useGetAllNoShowsQuery,
  useGetSingleNoShowQuery,
  useApproveNoShowMutation,
  useDeclineNoShowMutation,
  // Passenger Refunds
  useGetAllPassengerRefundsQuery,
  useGetSinglePassengerRefundQuery,
  useApprovePassengerRefundMutation,
  useDeclinePassengerRefundMutation,
} = tripsApi;