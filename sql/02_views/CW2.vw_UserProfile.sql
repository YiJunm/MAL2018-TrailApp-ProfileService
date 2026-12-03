USE [TrailAppDB]
GO

/****** Object:  View [CW2].[vw_UserProfile]    Script Date: 12/3/2026 2:19:33 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   VIEW [CW2].[vw_UserProfile] AS
SELECT
    u.UserID,
    u.Username,
    u.Email,
    r.RoleName,
    a.ActivityName AS PreferredActivity
FROM CW2.Users u
JOIN CW2.ROLES r ON u.RoleID = r.RoleID
LEFT JOIN CW2.USER_PREFERENCE up ON u.UserID = up.UserID
LEFT JOIN CW2.ACTIVITY_TYPE a ON up.ActivityID = a.ActivityID;

GO


