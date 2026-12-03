USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_GetUserProfiles]    Script Date: 12/3/2026 2:24:33 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   PROCEDURE [CW2].[sp_GetUserProfiles]
    @UserId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @UserId IS NULL
    BEGIN
        SELECT UserId, Username, Email, Location, PreferredActivities, RoleName
        FROM CW2.UserProfiles
        ORDER BY UserId;
    END
    ELSE
    BEGIN
        SELECT UserId, Username, Email, Location, PreferredActivities, RoleName
        FROM CW2.UserProfiles
        WHERE UserId = @UserId;
    END
END

GO


