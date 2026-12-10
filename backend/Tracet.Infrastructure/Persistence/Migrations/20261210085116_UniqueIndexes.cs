using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Tracet.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class UniqueIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_BlockedUsers_UserId",
                table: "BlockedUsers");

            migrationBuilder.AddColumn<string>(
                name: "PairKey",
                table: "Friendships",
                type: "TEXT",
                nullable: true,
                computedColumnSql: "CASE WHEN \"UserId\" < \"FriendId\" THEN \"UserId\" || '|' || \"FriendId\" ELSE \"FriendId\" || '|' || \"UserId\" END",
                stored: false);

            migrationBuilder.AddColumn<string>(
                name: "PairKey",
                table: "Conversations",
                type: "TEXT",
                nullable: true,
                computedColumnSql: "CASE WHEN \"User1Id\" < \"User2Id\" THEN \"User1Id\" || '|' || \"User2Id\" ELSE \"User2Id\" || '|' || \"User1Id\" END",
                stored: false);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Username",
                table: "Users",
                column: "Username",
                unique: true,
                filter: "\"Username\" <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_Locations_GooglePlaceId",
                table: "Locations",
                column: "GooglePlaceId",
                unique: true,
                filter: "\"GooglePlaceId\" IS NOT NULL AND \"GooglePlaceId\" <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_Friendships_PairKey",
                table: "Friendships",
                column: "PairKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Conversations_PairKey",
                table: "Conversations",
                column: "PairKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BlockedUsers_UserId_BlockedUserId",
                table: "BlockedUsers",
                columns: new[] { "UserId", "BlockedUserId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_Username",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Locations_GooglePlaceId",
                table: "Locations");

            migrationBuilder.DropIndex(
                name: "IX_Friendships_PairKey",
                table: "Friendships");

            migrationBuilder.DropIndex(
                name: "IX_Conversations_PairKey",
                table: "Conversations");

            migrationBuilder.DropIndex(
                name: "IX_BlockedUsers_UserId_BlockedUserId",
                table: "BlockedUsers");

            migrationBuilder.DropColumn(
                name: "PairKey",
                table: "Friendships");

            migrationBuilder.DropColumn(
                name: "PairKey",
                table: "Conversations");

            migrationBuilder.CreateIndex(
                name: "IX_BlockedUsers_UserId",
                table: "BlockedUsers",
                column: "UserId");
        }
    }
}
