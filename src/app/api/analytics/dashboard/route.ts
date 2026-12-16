import { NextRequest } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Member from "@/models/Member";
import Attendance from "@/models/Attendance";
import Payment from "@/models/Payment";
import { verifyAuthToken, isAdmin } from "@/middleware/auth";
import { sendSuccess, sendUnauthorized, sendError } from "@/utils/response";
import { subDays, startOfDay, format } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const decoded = verifyAuthToken(req);
    if (!decoded || !isAdmin(decoded)) {
      return sendUnauthorized();
    }

    await connectToDatabase();

    const today = new Date();
    const startOfToday = startOfDay(today);

    // 1. Members Count
    const totalMembers = await Member.countDocuments({});
    const activeMembers = await Member.countDocuments({ membershipStatus: "Active" });
    const expiringMembers = await Member.countDocuments({ membershipStatus: "Expiring Soon" });
    const expiredMembers = await Member.countDocuments({ membershipStatus: "Expired" });
    const pendingMembers = await Member.countDocuments({ membershipStatus: "Pending" });

    // 2. Real-Time Occupancy & Attendance using IST YYYY-MM-DD format matching AttendanceSchema
    const istOffset = 5.5 * 60 * 60 * 1000;
    const todayDateStr = new Date(Date.now() + istOffset).toISOString().split("T")[0];

    const todayAttendanceDocs = await Attendance.find({ date: todayDateStr }).sort({
      createdAt: -1,
    });
    const todayCheckins = todayAttendanceDocs.length;
    const currentOccupancy = todayCheckins;

    // 3. Financial calculations
    let totalRevenue = 0;
    let pendingDues = 0;

    if (global.useMockDatabase) {
      const membersList = await Member.find({}, "totalFee totalPaid remainingAmount");
      membersList.forEach((m: any) => {
        totalRevenue += m.totalPaid || 0;
        pendingDues += m.remainingAmount || 0;
      });
    } else {
      const financialStats = await Member.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalPaid" },
            pendingDues: { $sum: "$remainingAmount" },
          },
        },
      ]);
      if (financialStats.length > 0) {
        totalRevenue = financialStats[0].totalRevenue || 0;
        pendingDues = financialStats[0].pendingDues || 0;
      }
    }

    // Calculate Today's Collection & 6-month Revenue Chart from Payment records
    let todayCollection = 0;
    const monthlyTotals = new Map<string, number>();
    const monthBuckets: { key: string; name: string }[] = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      monthBuckets.push({
        key: format(d, "yyyy-MM"),
        name: format(d, "MMM"),
      });
      monthlyTotals.set(format(d, "yyyy-MM"), 0);
    }

    try {
      const allPayments = await Payment.find({});
      allPayments.forEach((p: any) => {
        const pDate = new Date(p.date);
        if (!isNaN(pDate.getTime())) {
          if (pDate >= startOfToday) {
            todayCollection += p.amount || 0;
          }
          const monthKey = format(pDate, "yyyy-MM");
          if (monthlyTotals.has(monthKey)) {
            monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) || 0) + (p.amount || 0));
          }
        }
      });
    } catch (e) {
      console.error("Failed to calculate today's collection:", e);
    }

    const revenueChart = monthBuckets.map((b) => ({
      name: b.name,
      revenue: monthlyTotals.get(b.key) || 0,
    }));

    // 4. Inactive members (no visit in last 15 days)
    const fifteenDaysAgo = subDays(today, 15);
    const inactiveMembersCount = await Member.countDocuments({
      $or: [{ lastVisit: { $lt: fifteenDaysAgo } }, { lastVisit: null }],
    });

    // 5. Today's Checked-In Members List
    const allMembersForLookup = await Member.find({}, "name fullName profileImage");
    const memberMap = new Map<string, any>();
    allMembersForLookup.forEach((m: any) => {
      memberMap.set(m._id.toString(), m);
    });

    const liveOccupancy = todayAttendanceDocs.map((session: any) => {
      const uId = session.userId ? session.userId.toString() : "";
      const member = memberMap.get(uId);
      const checkInIso =
        session.createdAt ||
        (session.date && session.time ? `${session.date}T${session.time}+05:30` : new Date().toISOString());

      return {
        memberId: uId || session._id.toString(),
        fullName: member?.fullName || member?.name || session.name || "Gym Member",
        profileImage: member?.profileImage,
        checkIn: checkInIso,
      };
    });

    return sendSuccess("Dashboard statistics loaded", {
      statistics: {
        totalMembers,
        activeMembers,
        expiringMembers,
        expiredMembers,
        currentOccupancy,
        todayCheckins,
        totalRevenue,
        pendingDues,
        inactiveMembersCount,
        pendingMembers,
        todayCollection,
      },
      liveOccupancy,
      revenueChart,
    });
  } catch (error) {
    return sendError("Failed to fetch dashboard statistics", error, 500);
  }
}
