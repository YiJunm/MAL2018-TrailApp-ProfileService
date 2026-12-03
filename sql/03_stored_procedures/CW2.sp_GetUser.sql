USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_GetUser]    Script Date: 12/3/2026 2:22:51 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   PROCEDURE [CW2].[sp_GetUser]
    @UserID INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @UserID IS NULL
    BEGIN
        SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
        FROM CW2.Users u
        LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
        ORDER BY u.UserID;
    END
    ELSE
    BEGIN
        SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
        FROM CW2.Users u
        LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
        WHERE u.UserID = @UserID;
    END
END

GO


