USE TrailAppDB;
GO

CREATE OR ALTER PROCEDURE CW2.sp_DeleteUser
    @UserID INT
AS
BEGIN
    SET NOCOUNT ON;

    ;IF NOT EXISTS (SELECT 1 FROM CW2.Users WHERE UserID = @UserID)
    BEGIN
        THROW 50003, 'User not found.', 1;
    END;

    DELETE FROM CW2.Users
    OUTPUT DELETED.UserID, DELETED.Username
    WHERE UserID = @UserID;
END
GO
