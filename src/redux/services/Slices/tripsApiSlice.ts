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
    }),

    getSingleNoShow: builder.query({
      query: (id: string) => ({
        url: `/v1/admin/no-shows/${id}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [{ type: "NoShows", id }],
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
    }),

    getSinglePassengerRefund: builder.query({
      query: (id: string) => ({
        url: `/v1/admin/driver-no-shows/${id}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [
        { type: "PassengerRefunds", id },
      ],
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